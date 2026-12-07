interface ContactEnquiry {
  name: string;
  email: string;
  phone: string;
  message: string;
  /** Cloudflare Turnstile token from the widget under the form. */
  token: string;
  /** Honeypot field; empty for people. */
  company_website: string;
}

/**
 * Our Cloudflare Worker (worker/index.ts) checks the Turnstile token and sends
 * the enquiry to hi@shaffedits.com through Resend. No keys live in the browser.
 */
export const CONTACT_ENDPOINT =
  import.meta.env.VITE_CONTACT_ENDPOINT?.trim() || "https://shaffedits-contact.WORKERS_SUBDOMAIN.workers.dev";

/** Turnstile Site Key (public). Local dev uses Cloudflare's always-pass test key. */
export const TURNSTILE_SITE_KEY = import.meta.env.DEV ? "1x00000000000000000000AA" : "0x4AAAAAAGj1DsjNUE7gS86A";

export class ContactError extends Error {
  constructor(public code: string) {
    super(code);
  }
}

export async function sendContactEnquiry(data: ContactEnquiry) {
  const res = await fetch(CONTACT_ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(data),
  });
  const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
  if (!res.ok || !body.ok) throw new ContactError(body.error ?? `http_${res.status}`);
}
