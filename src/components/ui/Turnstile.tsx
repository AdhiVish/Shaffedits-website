import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";

declare global {
  interface Window {
    turnstile?: {
      render(el: HTMLElement, opts: Record<string, unknown>): string;
      reset(id?: string): void;
      remove(id?: string): void;
    };
  }
}

const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let loading: Promise<void> | null = null;

function loadScript() {
  if (window.turnstile) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      loading = null;
      reject(new Error("Turnstile failed to load"));
    };
    document.head.appendChild(s);
  });
  return loading;
}

export interface TurnstileHandle {
  reset(): void;
}

/**
 * Cloudflare Turnstile bot check. The script loads only once the form is near
 * the screen, and in "managed" mode most people never see a puzzle.
 */
export const Turnstile = forwardRef<TurnstileHandle, { siteKey: string; onToken: (token: string) => void }>(
  function Turnstile({ siteKey, onToken }, ref) {
    const box = useRef<HTMLDivElement>(null);
    const id = useRef<string | null>(null);
    const cb = useRef(onToken);
    cb.current = onToken;

    useImperativeHandle(ref, () => ({
      reset() {
        cb.current("");
        if (id.current) window.turnstile?.reset(id.current);
      },
    }));

    useEffect(() => {
      const el = box.current;
      if (!el) return;
      let cancelled = false;
      const io = new IntersectionObserver(
        ([e]) => {
          if (!e.isIntersecting) return;
          io.disconnect();
          loadScript()
            .then(() => {
              if (cancelled || !window.turnstile || id.current) return;
              id.current = window.turnstile.render(el, {
                sitekey: siteKey,
                theme: "dark",
                size: "flexible",
                callback: (t: string) => cb.current(t),
                "expired-callback": () => cb.current(""),
                "error-callback": () => cb.current(""),
              });
            })
            .catch((err) => console.error(err));
        },
        { rootMargin: "400px" },
      );
      io.observe(el);
      return () => {
        cancelled = true;
        io.disconnect();
        if (id.current) window.turnstile?.remove(id.current);
        id.current = null;
      };
    }, [siteKey]);

    return <div ref={box} className="min-h-[65px] w-full max-w-[400px]" />;
  },
);
