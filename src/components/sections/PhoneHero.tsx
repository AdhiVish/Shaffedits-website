import { useEffect, useRef, useState, type CSSProperties } from "react";
import { motion, useMotionValue } from "motion/react";
import { GlowButton } from "../ui/GlowButton";
import { ArrowButton } from "../ui/ArrowButton";
import logoWhiteSmall from "@/assets/logo-white-1600.webp";
import { CARDS, EASE, MaskedLine, base, markReturning, wait } from "./Hero";

/**
 * Phone hero: same look as the desktop hero, but nothing is recalculated per
 * scroll frame. Phones scroll on their own thread, so scroll-scrubbed JS
 * transforms trail the finger and stutter. Here the hero just flips between two
 * states the moment you start scrolling, and CSS transitions (run on the GPU)
 * animate the change: the words fly apart, the cards are flung out, the logo
 * glides to the centre and turns solid white. Then the pinned stage lets go and
 * the logo rises with the page.
 */
const T = "transform 0.9s cubic-bezier(0.16,1,0.3,1), opacity 0.7s ease";
const layer = (style: CSSProperties): CSSProperties => ({ transition: T, willChange: "transform, opacity", ...style });

export function PhoneHero() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const [out, setOut] = useState(false);
  const [drop, setDrop] = useState(0);
  const zero = useMotionValue("0vw");

  // Flip when the hero has scrolled a little. Only re-renders on the flip itself.
  useEffect(() => {
    const on = () => {
      const el = sectionRef.current;
      if (!el) return;
      const next = -el.getBoundingClientRect().top > window.innerHeight * 0.08;
      setOut((o) => (o === next ? o : next));
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  // How far below the screen centre the CTA row sits: the dim logo starts there.
  useEffect(() => {
    const measure = () => {
      const stage = stageRef.current;
      const row = ctaRef.current;
      if (!stage || !row) return;
      let top = 0;
      let el: HTMLElement | null = row;
      while (el && el !== stage) {
        top += el.offsetTop;
        el = el.offsetParent as HTMLElement | null;
      }
      setDrop(Math.round(top + row.offsetHeight / 2 - stage.clientHeight / 2));
    };
    measure();
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  useEffect(() => markReturning, []);

  return (
    <section ref={sectionRef} id="top" className="relative h-[150svh] bg-black text-white">
      <div
        ref={stageRef}
        className="sticky top-0 flex h-svh flex-col items-center justify-center overflow-hidden px-6 pb-40 pt-36"
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%]"
          style={{ background: "radial-gradient(ellipse 70% 100% at 50% 100%, rgba(255,255,255,0.08), transparent 70%)" }}
        />

        {/* logo: dim and low, then solid white in the centre */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
          style={layer({
            transform: `translate3d(0, ${out ? 0 : drop}px, 0) scale(${out ? 1.06 : 1})`,
            opacity: out ? 1 : 0.07,
            transition: "transform 1s cubic-bezier(0.16,1,0.3,1), opacity 0.9s ease",
          })}
        >
          <motion.img
            src={logoWhiteSmall}
            alt=""
            draggable={false}
            decoding="async"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.6, delay: wait(1), ease: EASE }}
            className="w-[92vw] select-none"
          />
        </div>

        {CARDS.filter((c) => !c.desktopOnly).map((c, i) => (
          <div
            key={c.src}
            aria-hidden
            className={`pointer-events-none absolute ${c.pos} ${c.w} opacity-45`}
            style={{ transform: `rotate(${c.rot}deg)` }}
          >
            <div
              style={layer({
                transform: out
                  ? `translate3d(${c.fx * 42}vw, ${c.fy * 38}vh, 0) scale(2.4) rotate(${c.fx * 50}deg)`
                  : "translate3d(0,0,0)",
                opacity: out ? 0 : 1,
              })}
            >
              <motion.img
                src={`${base}showcase/${c.src}.webp`}
                alt=""
                draggable={false}
                decoding="async"
                initial={{ opacity: 0, scale: 0.4, y: 120, rotate: c.fx * -40 }}
                animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
                transition={{ type: "spring", stiffness: 90, damping: 14, delay: wait(1.3) + i * 0.08 }}
                className="hero-card block h-auto w-full rounded-xl"
              />
            </div>
          </div>
        ))}

        {/* edge shading: fades so the logo reads as solid white */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(0,0,0,0.75)_100%)]"
          style={layer({ opacity: out ? 0 : 1 })}
        />

        <div className="relative z-10 mx-auto max-w-6xl text-center" style={layer({ opacity: out ? 0 : 1 })}>
          <motion.p
            initial={{ opacity: 0, letterSpacing: "0.9em" }}
            animate={{ opacity: 1, letterSpacing: "0.4em" }}
            transition={{ duration: 1.4, delay: wait(1.3), ease: EASE }}
            className="mb-6 inline-flex items-center gap-3 text-xs font-medium uppercase text-white/70"
          >
            <span className="chrome-bg relative inline-flex h-2 w-2 rounded-full" />
            Creative Agency
          </motion.p>

          <h1 className="mx-auto max-w-5xl font-display text-[clamp(2.75rem,8vw,7.5rem)] font-black leading-[0.95] tracking-tight">
            <span className="block" style={layer({ transform: `translate3d(${out ? -38 : 0}vw,0,0)` })}>
              <MaskedLine words={["We", "build", "brands"]} start={1.5} x={zero} />
            </span>
            <span className="block" style={layer({ transform: `translate3d(${out ? 38 : 0}vw,0,0)` })}>
              <MaskedLine words={["people", "remember"]} start={1.85} accentIndex={0} x={zero} />
            </span>
          </h1>

          <div style={layer({ transform: `translate3d(0,${out ? 18 : 0}vh,0)` })}>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: wait(2.3) }}
              className="mx-auto mt-8 max-w-2xl text-base text-white/75"
            >
              Creative strategy. Exceptional storytelling. Content that performs.
            </motion.p>
            <motion.div
              ref={ctaRef}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: wait(2.5) }}
              className="mt-10 flex flex-col items-center justify-center gap-6"
            >
              <GlowButton as="a" href="#contact" tone="lime">
                Book a Call
              </GlowButton>
              <ArrowButton as="a" href="#work" tone="onDark" label="View Our Work" />
            </motion.div>
          </div>
        </div>

        <div
          className="pointer-events-none absolute bottom-6 left-1/2 z-10 -translate-x-1/2 text-center"
          style={{ opacity: out ? 0 : 1, transition: "opacity 0.3s ease" }}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: wait(3.1) }}
            className="flex flex-col items-center gap-2 text-[10px] font-bold uppercase tracking-[0.4em] text-white/50"
          >
            scroll
            <span className="neon-line block h-8 w-px" />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
