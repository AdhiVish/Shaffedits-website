import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import logo from "@/assets/logo-white.png";
import { SECTIONS, scrollToSection, useActiveSection } from "./shared";

/** Treat the page as a 3-minute film: scroll position → timecode. */
const FILM_SECONDS = 180;
const FPS = 24;
const pad = (n: number) => String(Math.floor(n)).padStart(2, "0");
const timecode = (p: number) => {
  const t = Math.max(0, Math.min(1, p)) * FILM_SECONDS;
  return `00:${pad(t / 60)}:${pad(t % 60)}:${pad((t % 1) * FPS)}`;
};

type Clip = { id: string; label: string; start: number; end: number };

/**
 * Concept B, "Timeline": the bar is an editing timeline. Each home section is a
 * clip sized by how long it really is on the page; a lime playhead moves with the
 * scroll and a running timecode shows where you are in the "film". Click a clip to
 * jump. On phones the track runs full width under the bar.
 */
export function NavTimeline() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isHome = pathname === "/";
  const active = useActiveSection(isHome);
  const [clips, setClips] = useState<Clip[]>(() => evenClips());
  const [open, setOpen] = useState(false);
  const heads = useRef<HTMLSpanElement[]>([]);
  const tcRefs = useRef<HTMLSpanElement[]>([]);

  useEffect(() => setOpen(false), [pathname]);

  // Measure clip positions from the real sections (home only).
  useEffect(() => {
    if (!isHome) return setClips(evenClips());
    const measure = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max <= 0) return;
      const tops = SECTIONS.map((s) => {
        const el = document.getElementById(s.id);
        return el ? el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.5 : 0;
      });
      setClips(
        SECTIONS.map((s, i) => ({
          id: s.id,
          label: s.label,
          start: Math.max(0, Math.min(1, tops[i] / max)),
          end: Math.max(0, Math.min(1, i + 1 < tops.length ? tops[i + 1] / max : 1)),
        })),
      );
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    return () => ro.disconnect();
  }, [isHome]);

  // Playhead + timecode follow the scroll (written straight to the DOM, no re-render).
  useEffect(() => {
    let raf = 0;
    const draw = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? window.scrollY / max : 0;
      // clips are drawn equal width; the playhead moves through each clip at the
      // pace of its real section, so it always sits on the section you're reading
      const n = clips.length;
      let x = 0;
      if (p >= clips[0].start) {
        const i = Math.max(0, clips.findIndex((c) => p < c.end));
        const c = clips[i === -1 ? n - 1 : i];
        const idx = i === -1 ? n - 1 : i;
        const local = c.end > c.start ? Math.min(1, (p - c.start) / (c.end - c.start)) : 1;
        x = (idx + local) / n;
      }
      heads.current.forEach((h) => h && (h.style.transform = `translateX(${x * (h.parentElement?.clientWidth ?? 0)}px)`));
      const tc = timecode(p);
      tcRefs.current.forEach((t) => t && (t.textContent = tc));
    };
    const on = () => (raf ||= requestAnimationFrame(draw));
    draw();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, [clips]);

  const go = (id: string) => {
    setOpen(false);
    if (isHome) scrollToSection(id);
    else navigate(`/#${id}`);
  };

  const track = (thin: boolean, k: number) => (
    <div className={`relative w-full ${thin ? "h-2" : "h-9"}`}>
      {clips.map((c, i) => {
        const on = isHome && active === c.id;
        return (
          <button
            key={c.id}
            type="button"
            onClick={() => go(c.id)}
            aria-label={`Go to ${c.label}`}
            className={`group absolute inset-y-0 overflow-hidden border text-left transition-colors duration-300 ${
              thin ? "rounded-[2px]" : "rounded-md"
            } ${on ? "border-[#2641FF] bg-[#2641FF]" : "border-white/15 bg-white/[0.04] hover:border-white/40 hover:bg-white/10"}`}
            style={{ left: `calc(${(i / clips.length) * 100}% + 2px)`, width: `calc(${100 / clips.length}% - 4px)` }}
          >
            {!thin && (
              <span
                className={`block truncate px-2 text-[10px] font-bold uppercase leading-9 tracking-[0.18em] ${
                  on ? "text-[#AEFF00]" : "text-white/60 group-hover:text-white"
                }`}
              >
                {c.label}
              </span>
            )}
          </button>
        );
      })}
      {/* playhead */}
      <span
        ref={(el) => {
          if (el) heads.current[k] = el;
        }}
        aria-hidden
        className="pointer-events-none absolute -inset-y-1 left-0 w-0 will-change-transform"
      >
        <span className={`absolute -inset-y-0 -left-px w-[2px] bg-[#AEFF00] ${thin ? "" : "shadow-[0_0_10px_#AEFF00]"}`} />
        {!thin && <span className="absolute -left-[5px] -top-1 h-0 w-0 border-x-[6px] border-t-[7px] border-x-transparent border-t-[#AEFF00]" />}
      </span>
    </div>
  );

  return (
    <header className={`fixed inset-x-0 top-0 z-[160] border-b border-white/10 text-white transition-colors ${open ? "bg-black" : "bg-black/90"}`}>
      <div className="flex h-14 items-center gap-4 px-4 md:h-16 md:gap-6 md:px-6">
        <Link to="/" aria-label="Shaffedits home" className="shrink-0">
          <img src={logo} alt="SHAFFEDITS" className="h-8 w-auto md:h-9" />
        </Link>

        <Link
          to="/about"
          className={`hidden text-[11px] font-bold uppercase tracking-[0.2em] transition-colors md:block ${
            pathname === "/about" ? "text-[#AEFF00]" : "text-white/60 hover:text-white"
          }`}
        >
          About
        </Link>

        {/* desktop timeline */}
        <div className="hidden min-w-0 flex-1 md:block">{track(false, 0)}</div>

        <div className="ml-auto flex shrink-0 items-center gap-3 md:ml-0">
          <span className="flex items-center gap-2 rounded-md border border-white/10 px-2.5 py-1.5 font-mono text-[11px] tabular-nums text-white/80">
            <span className="size-1.5 animate-pulse rounded-full bg-red-500" />
            <span ref={(el) => { if (el) tcRefs.current[0] = el; }}>00:00:00:00</span>
          </span>
          <Link
            to={isHome ? "#contact" : "/#contact"}
            className="hidden rounded-full bg-[#AEFF00] px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#2641FF] transition-transform hover:scale-105 md:inline-flex"
          >
            Book a call
          </Link>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            className="chrome-bg grid size-10 place-items-center rounded-full md:hidden"
          >
            <span className="relative block h-3 w-4">
              <span className={`absolute left-0 top-0 h-[2px] w-4 bg-current transition-transform duration-300 ${open ? "translate-y-[5px] rotate-45" : ""}`} />
              <span className={`absolute bottom-0 left-0 h-[2px] w-4 bg-current transition-transform duration-300 ${open ? "-translate-y-[5px] -rotate-45" : ""}`} />
            </span>
          </button>
        </div>
      </div>

      {/* phone: thin full-width track under the bar */}
      <div className="px-4 pb-2 md:hidden">{track(true, 1)}</div>

      {/* phone menu: the edit "bin", one row per clip with its in-point */}
      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ height: 0 }}
            animate={{ height: "auto" }}
            exit={{ height: 0 }}
            transition={{ duration: 0.4, ease: [0.76, 0, 0.24, 1] }}
            className="overflow-hidden border-t border-white/10 md:hidden"
          >
            <ul className="px-4 py-3">
              {[{ id: "about", label: "About", start: 0, end: 0 }, ...clips].map((c, i) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => (c.id === "about" ? navigate("/about") : go(c.id))}
                    className="flex w-full items-center gap-4 border-b border-white/10 py-3.5 text-left"
                  >
                    <span className="w-6 text-[10px] font-bold text-[#AEFF00]">0{i + 1}</span>
                    <span className={`font-display text-2xl font-black uppercase ${isHome && active === c.id ? "text-[#2641FF]" : ""}`}>
                      {c.label}
                    </span>
                    <span className="ml-auto font-mono text-[10px] tabular-nums text-white/40">
                      {c.id === "about" ? "PAGE" : timecode(c.start)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="px-4 pb-4">
              <Link
                to={isHome ? "#contact" : "/#contact"}
                onClick={() => setOpen(false)}
                className="block rounded-full bg-[#AEFF00] py-3 text-center text-[11px] font-bold uppercase tracking-[0.2em] text-[#2641FF]"
              >
                Book a call
              </Link>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

function evenClips(): Clip[] {
  return SECTIONS.map((s, i) => ({ id: s.id, label: s.label, start: i / SECTIONS.length, end: (i + 1) / SECTIONS.length }));
}
