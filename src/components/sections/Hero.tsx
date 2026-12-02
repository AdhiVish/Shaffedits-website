import { useEffect, useRef, useState } from "react";
import { motion, useTransform, type MotionValue } from "motion/react";
import { PhoneHero, supportsScrollTimeline } from "./PhoneHero";
import { ReelStrip, Viewfinder, logoMask } from "./HeroLogoReel";
import { useJsScroll } from "@/components/wild/useJsScroll";
import { useIsPhone } from "@/lib/usePhone";
import { GlowButton } from "../ui/GlowButton";
import { ArrowButton } from "../ui/ArrowButton";
import logoWhite from "@/assets/logo-white.png";
// Phones get a 1600px copy: the full 3857px PNG is a huge texture to move and fade every frame.
import logoWhiteSmall from "@/assets/logo-white-1600.webp";

export const EASE = [0.16, 1, 0.3, 1] as const;
export const base = import.meta.env.BASE_URL;

/**
 * The entrance delays are timed to start as the first-visit preloader lifts.
 * Coming back to the home page from another page there is no preloader, so
 * everything plays ~1.2s sooner instead of leaving the hero empty.
 */
let returning = false;
export const wait = (s: number) => (returning ? Math.max(0, s - 1.2) : s);
/** Call when the hero unmounts: if we're leaving the home page, the next visit skips the preloader wait. */
export const markReturning = () => {
  const home = base.replace(/\/$/, "");
  if (window.location.pathname.replace(/\/$/, "") !== home) returning = true;
};

/** One headline line whose words rise out from behind a mask. */
export function MaskedLine({
  words,
  start,
  accentIndex,
  x,
}: {
  words: string[];
  start: number;
  accentIndex?: number;
  x: MotionValue<string>;
}) {
  return (
    <motion.span className="block" style={{ x, willChange: "transform" }}>
      {words.map((w, i) => (
        <span key={w + i} className="inline-block overflow-hidden pb-[0.12em] align-bottom">
          <motion.span
            className={"inline-block " + (i === accentIndex ? "chrome-text pr-[0.08em] italic font-light" : "")}
            initial={{ y: "110%", rotate: 6 }}
            animate={{ y: "0%", rotate: 0 }}
            transition={{ duration: 1.1, delay: wait(start) + i * 0.09, ease: EASE }}
          >
            {w}
            {i < words.length - 1 ? " " : ""}
          </motion.span>
        </span>
      ))}
    </motion.span>
  );
}

/** Phones get their own hero (see PhoneHero); desktop keeps the scroll-scrubbed one. */
export function Hero() {
  // Phones whose browser has CSS scroll timelines get the stutter-free version;
  // older phone browsers fall back to the JS-driven one.
  return useIsPhone() && supportsScrollTimeline() ? <PhoneHero /> : <DesktopHero />;
}

function DesktopHero() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const phone = useIsPhone();
  const spotRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);

  // The hero is only a little taller than the screen: one short pinned beat, then straight on to the next section.
  const { scrollYProgress: p } = useJsScroll({ target: sectionRef, offset: ["start start", "end end"] });

  const headScale = useTransform(p, [0, 0.4], [1, 0.72]);
  const headOpacity = useTransform(p, [0, 0.35], [1, 0]);
  const line1X = useTransform(p, [0, 0.4], ["0vw", "-38vw"]);
  const line2X = useTransform(p, [0, 0.4], ["0vw", "38vw"]);
  const subY = useTransform(p, [0, 0.35], ["0vh", "18vh"]);
  const hintOpacity = useTransform(p, [0, 0.08], [1, 0]);

  // The dimmed Shaffedits logo behind the hero sits low, level with the Book a Call / View Our Work row.
  // It brightens and glides back to the centre while the words fade out, and only once they're
  // gone does it rise, carrying on up as the next section arrives.
  // The logo starts as a window onto the work (the reel shows through its letters, see HeroLogoReel);
  // as the words fade, the reel fades and the logo fills solid white.
  const whiteOpacity = useTransform(p, [0, 0.38], [0.08, 1]);
  // starts half-strength so the tagline and buttons on top stay easy to read
  const reelOpacity = useTransform(p, [0, 0.3], [0.5, 0]);
  // the viewfinder frame pulls away as you scroll
  const vfOpacity = useTransform(p, [0, 0.25], [1, 0]);
  const vfScale = useTransform(p, [0, 0.3], [1, 1.08]);
  // px from the screen centre down to the CTA row (measured below), and the screen height
  const [drop, setDrop] = useState({ y: 0, h: typeof window === "undefined" ? 900 : window.innerHeight });
  const logoY = useTransform(p, [0, 0.38, 1], [drop.y, 0, -0.24 * drop.h]);
  const logoScale = useTransform(p, [0, 0.4, 1], [1, 1.06, 1.12]);
  const vignette = useTransform(p, [0.05, 0.35], [1, 0]);

  // Measure how far below the screen centre the CTA row sits (before any scroll transforms).
  useEffect(() => {
    const measure = () => {
      const stage = stageRef.current;
      const row = ctaRef.current;
      if (!stage || !row) return;
      const st = stage.getBoundingClientRect();
      // offsetTop chain ignores transforms, so the scroll/entrance motion doesn't skew it
      let top = 0;
      let el: HTMLElement | null = row;
      while (el && el !== stage) {
        top += el.offsetTop;
        el = el.offsetParent as HTMLElement | null;
      }
      setDrop({ y: Math.round(top + row.offsetHeight / 2 - st.height / 2), h: window.innerHeight });
    };
    measure();
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  // Leaving the home page for another route: the next visit to the hero skips the preloader wait.
  // (React's dev double-mount also unmounts once, but the URL is still the home page then.)
  useEffect(() => markReturning, []);

  // Cursor spotlight + card parallax: written straight to CSS variables (no re-renders).
  useEffect(() => {
    const stage = stageRef.current;
    const spot = spotRef.current;
    if (!stage || !spot) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Phones/tablets have no cursor to follow — skip the loop entirely.
    if (window.matchMedia("(hover: none), (pointer: coarse)").matches) return;

    let tx = stage.clientWidth / 2;
    let ty = stage.clientHeight * 0.45;
    let x = tx;
    let y = ty;
    let raf = 0;

    const onMove = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect();
      tx = e.clientX - r.left;
      ty = e.clientY - r.top;
      // Wake the easing loop; it puts itself to sleep once it catches up,
      // so nothing runs (or repaints) while the cursor is still or off the hero.
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const loop = () => {
      x += (tx - x) * 0.08;
      y += (ty - y) * 0.08;
      if (Math.abs(tx - x) < 0.5 && Math.abs(ty - y) < 0.5) {
        x = tx;
        y = ty;
        raf = 0;
      }
      const w = stage.clientWidth || 1;
      const h = stage.clientHeight || 1;
      spot.style.setProperty("--mx", `${x}px`);
      spot.style.setProperty("--my", `${y}px`);
      stage.style.setProperty("--px", (-(x / w - 0.5) * 2).toFixed(3));
      stage.style.setProperty("--py", (-(y / h - 0.5) * 2).toFixed(3));
      if (raf) raf = requestAnimationFrame(loop);
    };
    stage.addEventListener("pointermove", onMove);
    return () => {
      stage.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section ref={sectionRef} id="top" className="relative h-[170vh] bg-black text-white">
      <div
        ref={stageRef}
        className="sticky top-0 flex h-svh flex-col items-center justify-center overflow-hidden px-6 pb-40 pt-36"
      >
        {/* Soft white horizon glow */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%]"
          style={{ background: "radial-gradient(ellipse 70% 100% at 50% 100%, rgba(255,255,255,0.08), transparent 70%)" }}
        />
        {!phone && <motion.div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/2 h-[80vmax] w-[80vmax] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,0.045),rgba(255,255,255,0.02)_55%,transparent)]"
          animate={phone ? undefined : { x: ["-18%", "14%", "-6%", "-18%"], y: ["-10%", "8%", "14%", "-10%"], scale: [1, 1.15, 0.95, 1] }}
          transition={{ duration: 26, repeat: Infinity, ease: "easeInOut" }}
        />}

        {/* Soft cursor spotlight */}
        <div ref={spotRef} aria-hidden className="pointer-events-none absolute inset-0 hidden md:block">
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(420px circle at var(--mx, 50%) var(--my, 45%), rgba(255,255,255,0.06), transparent 70%)",
            }}
          />
        </div>

        {/* Shaffedits logo: client work runs through the letters, then it turns solid white and rises */}
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
          style={{ y: logoY, scale: logoScale, willChange: "transform" }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.6, delay: wait(1), ease: EASE }}
            className="relative w-[92vw] max-w-[1500px] select-none md:w-[78vw]"
          >
            <motion.img
              src={phone ? logoWhiteSmall : logoWhite}
              alt=""
              draggable={false}
              decoding="async"
              style={{ opacity: whiteOpacity, willChange: "opacity" }}
              className="block h-auto w-full"
            />
            <motion.div
              className="absolute inset-0 overflow-hidden"
              style={{ ...logoMask(phone ? logoWhiteSmall : logoWhite), opacity: reelOpacity, willChange: "opacity" }}
            >
              <ReelStrip />
            </motion.div>
          </motion.div>
        </motion.div>

        {/* camera viewfinder frame */}
        <motion.div
          aria-hidden
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.2, delay: wait(2.2) }}
          className="pointer-events-none absolute inset-0"
        >
          <motion.div className="absolute inset-0" style={{ opacity: vfOpacity, scale: vfScale, willChange: "transform, opacity" }}>
            <Viewfinder />
          </motion.div>
        </motion.div>

        {/* edge shading: fades out as you scroll so the rising logo reads as solid white */}
        <motion.div
          aria-hidden
          style={{ opacity: vignette, willChange: "opacity" }}
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(0,0,0,0.75)_100%)]"
        />

        <motion.div
          style={phone ? { opacity: headOpacity, willChange: "opacity" } : { scale: headScale, opacity: headOpacity }}
          className="relative z-10 mx-auto max-w-6xl text-center"
        >
          <motion.p
            initial={{ opacity: 0, letterSpacing: "0.9em" }}
            animate={{ opacity: 1, letterSpacing: "0.4em" }}
            transition={{ duration: 1.4, delay: wait(1.3), ease: EASE }}
            className="mb-6 inline-flex items-center gap-3 text-xs font-medium uppercase text-white/70"
          >
            <span className="relative flex h-2 w-2">
              <span className="chrome-bg absolute inline-flex h-full w-full animate-ping rounded-full opacity-70" />
              <span className="chrome-bg relative inline-flex h-2 w-2 rounded-full" />
            </span>
            Creative Agency · Chennai
          </motion.p>

          <h1 className="mx-auto max-w-5xl font-display text-[clamp(2.75rem,8vw,7.5rem)] font-black leading-[0.95] tracking-tight">
            <MaskedLine words={["We", "build", "brands"]} start={1.5} x={line1X} />
            <MaskedLine words={["people", "remember"]} start={1.85} accentIndex={0} x={line2X} />
          </h1>

          <motion.div style={{ y: subY, willChange: "transform" }}>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: wait(2.3) }}
              className="mx-auto mt-8 max-w-2xl text-base text-white/75 md:text-lg"
            >
              Creative strategy. Exceptional storytelling. Content that performs.
            </motion.p>
            <motion.div
              ref={ctaRef}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: wait(2.5) }}
              className="mt-10 flex flex-col items-center justify-center gap-6 sm:flex-row"
            >
              <GlowButton as="a" href="#contact" tone="lime">
                Book a Call
              </GlowButton>
              <ArrowButton as="a" href="#work" tone="onDark" label="View Our Work" />
            </motion.div>
          </motion.div>
        </motion.div>

        {/* scroll hint */}
        <motion.div
          style={{ opacity: hintOpacity }}
          className="pointer-events-none absolute bottom-6 left-1/2 z-10 -translate-x-1/2 text-center md:bottom-8"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: wait(3.1) }}
            className="flex flex-col items-center gap-2 text-[10px] font-bold uppercase tracking-[0.4em] text-white/50"
          >
            scroll
            <motion.span
              className="neon-line block h-8 w-px origin-top"
              animate={{ scaleY: [0, 1, 0], y: [0, 0, 16] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
            />
          </motion.div>
        </motion.div>

      </div>
    </section>
  );
}
