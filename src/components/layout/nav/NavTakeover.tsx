import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import logo from "@/assets/logo-white.png";
import {
  EMAIL,
  INSTAGRAM,
  WHATSAPP,
  lenis,
  scrollToSection,
  useActiveSection,
  useChennaiTime,
  useHideOnScroll,
} from "./shared";

const base = import.meta.env.BASE_URL;
const EASE = [0.76, 0, 0.24, 1] as const;

// Each menu line has a photo that slides in beside it on hover (desktop).
const ITEMS = [
  { id: "about", label: "About", note: "Who we are", img: `${base}team/shafeeq.webp` },
  { id: "services", label: "Services", note: "Six disciplines", img: `${base}services/card-01.webp` },
  { id: "work", label: "Work", note: "Featured clients", img: `${base}services/card-04.webp` },
  { id: "videos", label: "Reels", note: "Watch the edits", img: `${base}videos/showreel.webp` },
  { id: "team", label: "Team", note: "The people", img: `${base}team/adhi.webp` },
  { id: "contact", label: "Contact", note: "Say hello", img: `${base}services/card-03.webp` },
];

/**
 * Concept A, "Takeover": no pill. A bare logo top-left and a MENU button
 * top-right that wipes open a full-screen black menu with huge outlined
 * words (fill blue on hover, photo preview beside them), live Chennai time
 * and direct contact links along the bottom.
 */
export function NavTakeover() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isHome = pathname === "/";
  const active = useActiveSection(isHome);
  const { hidden, scrolled } = useHideOnScroll(open);
  const [hover, setHover] = useState<number | null>(null);
  const time = useChennaiTime();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    lenis()?.stop();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", key);
    return () => {
      lenis()?.start();
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", key);
    };
  }, [open]);

  const go = (id: string) => {
    setOpen(false);
    if (id === "about") return navigate("/about");
    if (isHome) window.setTimeout(() => scrollToSection(id), 450);
    else navigate(`/#${id}`);
  };
  const current = pathname === "/about" ? "about" : active;

  return (
    <>
      <motion.header
        initial={{ y: -40, opacity: 0 }}
        animate={{ y: hidden ? -110 : 0, opacity: hidden ? 0 : 1 }}
        transition={{ duration: 0.45, ease: [0.25, 1, 0.5, 1] }}
        className="fixed inset-x-0 top-0 z-[160] flex items-center justify-between px-4 pt-4 md:px-8 md:pt-6"
      >
        {/* gentle shade so the bar reads over busy sections, no blur */}
        <div
          aria-hidden
          className={`pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/80 to-transparent transition-opacity duration-500 ${
            scrolled && !open ? "opacity-100" : "opacity-0"
          }`}
        />
        <Link to="/" className="relative" aria-label="Shaffedits home" onClick={() => setOpen(false)}>
          <img src={logo} alt="SHAFFEDITS" className="h-9 w-auto md:h-11" />
        </Link>

        <div className="relative flex items-center gap-3">
          <Link
            to={isHome ? "#contact" : "/#contact"}
            className={`hidden items-center gap-2 rounded-full bg-[#AEFF00] px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#2641FF] transition-[transform,opacity] duration-300 hover:scale-105 md:inline-flex ${
              open ? "pointer-events-none opacity-0" : ""
            }`}
          >
            Book a call
          </Link>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            className="group chrome-bg flex h-11 items-center gap-3 rounded-full pl-5 pr-4 text-[11px] font-bold uppercase tracking-[0.25em] md:h-12"
          >
            <span className="relative block h-4 overflow-hidden">
              <span className={`block transition-transform duration-500 ${open ? "-translate-y-1/2" : ""}`}>
                <span className="block h-4 leading-4">Menu</span>
                <span className="block h-4 leading-4">Close</span>
              </span>
            </span>
            <span className="relative block h-3 w-5">
              <span
                className={`absolute left-0 top-0 h-[2px] w-5 rounded bg-current transition-transform duration-500 ${
                  open ? "translate-y-[5px] rotate-45" : "group-hover:translate-x-0.5"
                }`}
              />
              <span
                className={`absolute bottom-0 left-0 h-[2px] rounded bg-current transition-all duration-500 ${
                  open ? "w-5 -translate-y-[5px] -rotate-45" : "w-3 group-hover:w-5"
                }`}
              />
            </span>
          </button>
        </div>
      </motion.header>

      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              key="menu"
              className="fixed inset-0 z-[150] flex flex-col bg-black text-white"
              initial={{ clipPath: "circle(0% at calc(100% - 60px) 44px)" }}
              animate={{ clipPath: "circle(150% at calc(100% - 60px) 44px)" }}
              exit={{ clipPath: "circle(0% at calc(100% - 60px) 44px)" }}
              transition={{ duration: 0.75, ease: EASE }}
              role="dialog"
              aria-modal="true"
              aria-label="Site menu"
            >
              <div className="relative flex flex-1 items-center px-5 pt-24 md:px-16 md:pt-28">
                <ul className="relative z-10 w-full" onMouseLeave={() => setHover(null)}>
                  {ITEMS.map((it, i) => {
                    const on = hover === i;
                    const here = current === it.id;
                    return (
                      <li key={it.id} className="overflow-hidden border-b border-white/10 first:border-t">
                        <motion.button
                          type="button"
                          onClick={() => go(it.id)}
                          onMouseEnter={() => setHover(i)}
                          initial={{ y: "110%" }}
                          animate={{ y: 0 }}
                          exit={{ y: "110%" }}
                          transition={{ duration: 0.7, delay: 0.25 + i * 0.05, ease: EASE }}
                          className="group flex w-full items-baseline gap-3 py-1.5 text-left md:gap-6 md:py-2"
                        >
                          <span className="w-7 shrink-0 text-[10px] font-bold tracking-[0.2em] text-[#AEFF00] md:w-10 md:text-xs">
                            0{i + 1}
                          </span>
                          <span
                            className={`font-band text-[13.5vw] uppercase leading-[0.95] transition-[color,transform] duration-500 md:text-[6.4vw] ${
                              on || here ? "text-[#2641FF]" : "text-outline text-white"
                            } ${on ? "md:translate-x-6" : ""}`}
                            style={on || here ? { WebkitTextFillColor: "#2641FF" } : undefined}
                          >
                            {it.label}
                          </span>
                          <span
                            className={`ml-auto hidden text-xs uppercase tracking-[0.3em] transition-opacity duration-300 md:block lg:hidden ${
                              on ? "text-white/70 opacity-100" : "opacity-0"
                            }`}
                          >
                            {it.note}
                          </span>
                          {here && (
                            <span className="ml-auto self-center text-[9px] font-bold uppercase tracking-[0.3em] text-[#AEFF00] md:ml-4 md:text-[10px]">
                              ●<span className="hidden md:inline"> You're here</span>
                            </span>
                          )}
                        </motion.button>
                      </li>
                    );
                  })}
                </ul>

                {/* photo preview follows the hovered line (desktop) */}
                <div className="pointer-events-none absolute right-[18%] top-1/2 hidden h-[44vh] w-[16vw] -translate-y-1/2 lg:block">
                  <AnimatePresence>
                    {hover !== null && (
                      <motion.img
                        key={hover}
                        src={ITEMS[hover].img}
                        alt=""
                        initial={{ clipPath: "inset(100% 0 0 0)", scale: 1.15, rotate: -4 }}
                        animate={{ clipPath: "inset(0% 0 0 0)", scale: 1, rotate: -4 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.6, ease: EASE }}
                        className="absolute inset-0 h-full w-full rounded-2xl object-cover"
                      />
                    )}
                  </AnimatePresence>
                </div>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5, delay: 0.55 }}
                className="flex flex-wrap items-end justify-between gap-4 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-6 text-[11px] uppercase tracking-[0.25em] text-white/50 md:px-16 md:pb-10"
              >
                <span>
                  Chennai, IN · <span className="text-white">{time}</span> IST
                </span>
                <span className="flex gap-5">
                  <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="text-white transition-colors hover:text-[#AEFF00]">
                    WhatsApp
                  </a>
                  <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className="text-white transition-colors hover:text-[#AEFF00]">
                    Instagram
                  </a>
                  <a href={`mailto:${EMAIL}`} className="text-white transition-colors hover:text-[#AEFF00]">
                    Email
                  </a>
                </span>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}
