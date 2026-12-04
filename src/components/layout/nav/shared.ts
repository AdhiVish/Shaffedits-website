import { useEffect, useState } from "react";

type Lenis = { scrollTo: (t: number | HTMLElement, o?: object) => void; stop: () => void; start: () => void };
export const lenis = () => (window as unknown as { __lenis?: Lenis }).__lenis;

/** Home-page sections the navs point at, in page order. */
export const SECTIONS = [
  { id: "services", label: "Services" },
  { id: "work", label: "Work" },
  { id: "videos", label: "Reels" },
  { id: "team", label: "Team" },
  { id: "contact", label: "Contact" },
] as const;

/** Smooth-scroll to a home section (caller handles routing when off the home page). */
export function scrollToSection(id: string) {
  const el = id === "top" ? null : document.getElementById(id);
  const l = lenis();
  if (l) l.scrollTo(el ?? 0, { duration: 1.4 });
  else if (el) el.scrollIntoView({ behavior: "smooth" });
  else window.scrollTo({ top: 0, behavior: "smooth" });
}

/** Id of the section crossing the middle of the screen ("top" above the first). */
export function useActiveSection(enabled: boolean) {
  const [active, setActive] = useState("top");
  useEffect(() => {
    if (!enabled) return setActive("top");
    let raf = 0;
    const pick = () => {
      raf = 0;
      const mid = window.innerHeight * 0.5;
      let cur = "top";
      for (const s of SECTIONS) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top <= mid) cur = s.id;
      }
      setActive(cur);
    };
    const on = () => (raf ||= requestAnimationFrame(pick));
    pick();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, [enabled]);
  return active;
}

/** Hide on scroll down, show on scroll up. */
export function useHideOnScroll(off = false) {
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const on = () => {
      const y = window.scrollY;
      setScrolled(y > 20);
      setHidden(!off && y > last && y > 160);
      last = y;
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [off]);
  return { hidden, scrolled };
}

/** Live Chennai time, e.g. "14:05". */
export function useChennaiTime() {
  const fmt = () =>
    new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }).format(new Date());
  const [t, setT] = useState(fmt);
  useEffect(() => {
    const id = window.setInterval(() => setT(fmt()), 15000);
    return () => clearInterval(id);
  }, []);
  return t;
}

export const WHATSAPP = "https://wa.me/918807705502";
export const INSTAGRAM = "https://www.instagram.com/shaffedits/";
export const EMAIL = "hi@shaffedits.com";
