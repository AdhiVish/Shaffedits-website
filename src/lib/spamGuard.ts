/**
 * Contact-form spam checks, run in the browser before anything is sent.
 *
 * - Honeypot: a hidden field people never see; simple bots fill every field.
 * - Time check: a person needs a few seconds to fill the form; bots post instantly.
 * - Link check: messages stuffed with links are almost always spam.
 * - Cooldown: one browser can send at most one enquiry a minute, three an hour.
 *
 * A bot that trips a check is shown the normal "thanks" message, so it gets
 * no hint about what blocked it. These checks stop casual bots; the
 * Worker (worker/index.ts: Turnstile, honeypot, per-IP rate limit) stops the rest.
 */

const MIN_FILL_MS = 4000;
const MAX_LINKS = 2;
const COOLDOWN_MS = 60_000;
const HOURLY_MAX = 3;
const KEY = "se-sent";

export type SpamVerdict = "ok" | "bot" | "cooldown";

function readSends(): number[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? v.filter((t) => typeof t === "number") : [];
  } catch {
    return [];
  }
}

export function checkSpam(opts: { honeypot: string; startedAt: number; message: string }): SpamVerdict {
  if (opts.honeypot.trim()) return "bot";
  if (Date.now() - opts.startedAt < MIN_FILL_MS) return "bot";
  const links = opts.message.match(/https?:\/\/|www\./gi)?.length ?? 0;
  if (links > MAX_LINKS) return "bot";

  const now = Date.now();
  const recent = readSends().filter((t) => now - t < 3_600_000);
  if (recent.length >= HOURLY_MAX) return "cooldown";
  if (recent.length && now - recent[recent.length - 1] < COOLDOWN_MS) return "cooldown";
  return "ok";
}

/** Remember a successful send for the cooldown. */
export function recordSend() {
  try {
    const now = Date.now();
    const recent = readSends().filter((t) => now - t < 3_600_000);
    localStorage.setItem(KEY, JSON.stringify([...recent, now]));
  } catch {
    /* storage blocked: the cooldown just doesn't apply */
  }
}
