import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Link } from "react-router-dom";

/**
 * Cookie consent (same approach as the Tree Pulp site).
 *
 * The site itself only uses essential browser storage (this choice, and the
 * contact-form cooldown). Analytics (GA4, Meta Pixel…) must ONLY be loaded from
 * applyConsent(), so nothing tracks a visitor until they press Accept.
 * The footer's "Cookie settings" button reopens the banner via openCookieSettings().
 */

type Consent = { analytics: boolean; decided: boolean };
const KEY = "se-consent";
const OPEN_EVENT = "se:cookie-settings";

const readConsent = (): Consent => {
  try {
    const v = localStorage.getItem(KEY);
    if (v) return JSON.parse(v);
  } catch {
    /* storage blocked */
  }
  return { analytics: false, decided: false };
};

/** Google tag (Tag Manager container). Its domains are allowed in the CSP in vite.config.ts. */
const GTM_ID = "GTM-TDZ8P3M2";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/** Load analytics here, and only here, once the visitor has accepted. */
function applyConsent(c: Consent) {
  if (c.analytics) {
    if (window.gtag) {
      // already loaded this visit (e.g. re-accepted after rejecting)
      window.gtag("consent", "update", { analytics_storage: "granted" });
      return;
    }
    window.dataLayer = window.dataLayer || [];
    // eslint-disable-next-line prefer-rest-params
    window.gtag = function gtag() { window.dataLayer!.push(arguments); };
    // analytics only: no ad tracking or ad personalisation
    window.gtag("consent", "default", {
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    window.gtag("js", new Date());
    const s = document.createElement("script");
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
    document.head.appendChild(s);
  } else if (window.gtag) {
    // switched off in Cookie settings: stop analytics storage from now on
    window.gtag("consent", "update", { analytics_storage: "denied" });
  }
}

export const openCookieSettings = () => window.dispatchEvent(new Event(OPEN_EVENT));

export function CookieConsent() {
  const [c, setC] = useState<Consent>(readConsent);
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState(false);

  useEffect(() => {
    applyConsent(c);
    const show = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, show);
    // first visit: ask once the preloader and hero entrance have played
    const t = c.decided ? 0 : window.setTimeout(show, 4500);
    return () => {
      window.removeEventListener(OPEN_EVENT, show);
      clearTimeout(t);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const save = (analytics: boolean) => {
    const v = { analytics, decided: true };
    setC(v);
    try {
      localStorage.setItem(KEY, JSON.stringify(v));
    } catch {
      /* ignore */
    }
    applyConsent(v);
    setOpen(false);
    setPrefs(false);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-label="Cookie preferences"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 30 }}
          transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
          className="fixed bottom-4 left-4 right-4 z-[180] max-w-[400px] rounded-2xl border border-white/10 bg-[#0b0b0b] p-5 text-white shadow-[0_30px_60px_-20px_rgba(0,0,0,0.9)] sm:right-auto"
        >
          <p className="font-display text-base font-black">Your privacy, your choice</p>
          <p className="mt-2 text-[13px] leading-relaxed text-white/60">
            We use essential storage to run this site and, only with your permission, analytics cookies to see how it's
            used.{" "}
            <Link to="/privacy#cookies" className="text-white underline underline-offset-2">
              Cookie policy
            </Link>
          </p>
          {prefs && (
            <div className="mt-4 flex flex-col gap-2.5 rounded-xl bg-white/5 p-4 text-[13px]">
              <div className="flex items-center justify-between">
                Essential <span className="text-white/50">Always on</span>
              </div>
              <label className="flex cursor-pointer items-center justify-between">
                Analytics
                <input
                  type="checkbox"
                  checked={c.analytics}
                  onChange={(e) => setC({ ...c, analytics: e.target.checked })}
                  className="h-4 w-4 accent-[#2641FF]"
                />
              </label>
            </div>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-2 text-[13px] font-semibold">
            {prefs ? (
              <button type="button" onClick={() => save(c.analytics)} className="chrome-bg rounded-full px-5 py-2.5">
                Save choices
              </button>
            ) : (
              <>
                <button type="button" onClick={() => save(true)} className="chrome-bg rounded-full px-5 py-2.5">
                  Accept all
                </button>
                <button
                  type="button"
                  onClick={() => save(false)}
                  className="rounded-full border border-white/20 px-5 py-2.5 transition-colors hover:bg-white hover:text-black"
                >
                  Reject
                </button>
                <button type="button" onClick={() => setPrefs(true)} className="px-2 text-white/70 hover:text-white">
                  Preferences
                </button>
              </>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
