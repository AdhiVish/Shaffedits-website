/**
 * Browser-side cooldown for the contact form: one browser can send at most one
 * enquiry a minute, three an hour.
 *
 * Real bot blocking happens on the server (worker/index.ts: Cloudflare
 * Turnstile, per-IP rate limit). We deliberately do NOT silently drop messages
 * here any more: browser autofill can fill the hidden honeypot field, and a
 * real visitor would then see "thanks" while nothing was sent.
 */

const COOLDOWN_MS = 60_000;
const HOURLY_MAX = 3;
const KEY = "se-sent";

export type SpamVerdict = "ok" | "cooldown";

function readSends(): number[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? v.filter((t) => typeof t === "number") : [];
  } catch {
    return [];
  }
}

export function checkSpam(): SpamVerdict {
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
