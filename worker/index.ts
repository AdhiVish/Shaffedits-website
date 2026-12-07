/**
 * shaffedits-contact: the website's contact form backend.
 *
 * POST /  { name, email, phone, message, token, se_hp_check }
 *   1. origin must be the Shaffedits site (CORS)
 *   2. honeypot empty, fields valid and within limits
 *   3. per-IP rate limit
 *   4. Cloudflare Turnstile token verified server-side
 *   5. email sent to hi@shaffedits.com through Resend (Reply-To = visitor)
 *
 * Keys live only here as Worker secrets; the browser never sees them.
 */

interface Env {
  resend_key: string;
  turnstile_key: string;
  TO_EMAIL: string;
  FROM_EMAIL: string;
  ALLOWED_ORIGINS: string;
  RATE?: { limit(opts: { key: string }): Promise<{ success: boolean }> };
}

const LIMITS = { name: [2, 80], email: [5, 160], phone: [6, 30], message: [10, 1500] } as const;
type Field = keyof typeof LIMITS;

const json = (body: unknown, status: number, cors: Record<string, string>) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...cors } });

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function allowedOrigin(origin: string | null, env: Env): string | null {
  if (!origin) return null;
  const list = env.ALLOWED_ORIGINS.split(",").map((o) => o.trim());
  if (list.includes(origin)) return origin;
  if (/^http:\/\/localhost:\d+$/.test(origin)) return origin; // local testing (Turnstile still required)
  return null;
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const origin = allowedOrigin(req.headers.get("origin"), env);
    const cors: Record<string, string> = origin
      ? { "access-control-allow-origin": origin, "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type", "access-control-max-age": "86400", vary: "origin" }
      : {};

    if (req.method === "OPTIONS") return new Response(null, { status: origin ? 204 : 403, headers: cors });
    if (req.method !== "POST") return json({ ok: false, error: "method" }, 405, cors);
    if (!origin) return json({ ok: false, error: "origin" }, 403, cors);
    if (Number(req.headers.get("content-length") ?? 0) > 8000) return json({ ok: false, error: "size" }, 413, cors);

    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch {
      return json({ ok: false, error: "bad_json" }, 400, cors);
    }


    const data = {} as Record<Field, string>;
    for (const f of Object.keys(LIMITS) as Field[]) {
      const v = typeof body[f] === "string" ? (body[f] as string).trim() : "";
      const [min, max] = LIMITS[f];
      if (v.length < min || v.length > max) return json({ ok: false, error: "invalid", field: f }, 400, cors);
      data[f] = v;
    }
    if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(data.email)) return json({ ok: false, error: "invalid", field: "email" }, 400, cors);
    // Turnstile (below) is the real bot check. Honeypot / many links only flag the
    // email, never drop it silently: browser autofill can fill the honeypot.
    const honeypot = typeof body.se_hp_check === "string" && body.se_hp_check.trim() !== "";
    const manyLinks = (data.message.match(/https?:\/\//gi) ?? []).length > 2;
    const flag = honeypot || manyLinks ? "[possible spam] " : "";

    const ip = req.headers.get("cf-connecting-ip") ?? "unknown";
    if (env.RATE && !(await env.RATE.limit({ key: ip })).success) return json({ ok: false, error: "rate" }, 429, cors);

    const token = typeof body.token === "string" ? body.token : "";
    if (!token) return json({ ok: false, error: "captcha" }, 400, cors);
    const ts = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret: env.turnstile_key.trim(), response: token, remoteip: ip }),
    }).then(async (r) => (await r.json()) as { success: boolean; "error-codes"?: string[]; hostname?: string });
    if (!ts.success) {
      console.error("Turnstile rejected", ts["error-codes"], ts.hostname);
      return json({ ok: false, error: "captcha" }, 400, cors);
    }

    const rows = [
      ["Name", data.name],
      ["Email", data.email],
      ["Phone", data.phone],
    ]
      .map(([k, v]) => `<tr><td style="padding:4px 16px 4px 0;color:#666">${k}</td><td style="padding:4px 0"><b>${esc(v)}</b></td></tr>`)
      .join("");
    const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#111">
<h2 style="margin:0 0 12px">New enquiry from the website</h2>
<table>${rows}</table>
<p style="margin:16px 0 4px;color:#666">Message</p>
<p style="white-space:pre-wrap;margin:0">${esc(data.message)}</p>
<p style="margin-top:24px;color:#999;font-size:12px">Reply to this email to answer ${esc(data.name)} directly.</p></div>`;
    const text = `New enquiry from the website\n\nName: ${data.name}\nEmail: ${data.email}\nPhone: ${data.phone}\n\nMessage:\n${data.message}\n`;

    const sent = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${env.resend_key.trim()}`, "content-type": "application/json" },
      body: JSON.stringify({
        from: env.FROM_EMAIL,
        to: [env.TO_EMAIL],
        reply_to: data.email,
        subject: `${flag}New enquiry: ${data.name.replace(/[\r\n]+/g, " ")}`,
        html,
        text,
      }),
    });
    if (!sent.ok) {
      console.error("Resend failed", sent.status, await sent.text());
      return json({ ok: false, error: "send" }, 502, cors);
    }
    console.log("Enquiry sent", flag ? "(flagged)" : "");
    return json({ ok: true }, 200, cors);
  },
};
