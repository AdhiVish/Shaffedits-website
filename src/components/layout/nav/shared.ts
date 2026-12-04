import { useEffect, useState } from "react";

type Lenis = { scrollTo: (t: number | HTMLElement, o?: object) => void };
const lenis = () => (window as unknown as { __lenis?: Lenis }).__lenis;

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
