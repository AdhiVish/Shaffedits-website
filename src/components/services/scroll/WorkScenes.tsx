import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useTransform, type MotionValue } from "motion/react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowLeft } from "lucide-react";
import { GlowButton } from "@/components/ui/GlowButton";
import { useJsScroll } from "@/components/wild/useJsScroll";
import type { ServiceContent } from "@/data/serviceContent";
import type { WorkPiece } from "@/data/serviceWork";
import { services } from "@/data/services";
import { ArchFan } from "@/components/ui/ArchFan";

export const EASE = [0.16, 1, 0.3, 1] as const;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
/** Small deterministic "random" so every page scatters the same way on every visit. */
const rnd = (i: number, salt = 1) => {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const splitAlt = (alt: string) => {
  const [client, ...rest] = alt.split(" · ");
  return { client, piece: rest.join(" · ") || "Selected work" };
};

export function useMedia(q: string) {
  const [m, setM] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [q]);
  return m;
}

/** Section label used on every scene: "The work / 01". */
export function Kicker({ children, dark = true }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <p className={`mb-3 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.4em] md:text-xs ${dark ? "text-white/55" : "text-black/50"}`}>
      <span className="neon-line inline-block h-px w-8" />
      {children}
    </p>
  );
}

/* ------------------------------------------------------------------ */
/* 1. HERO — the headline scatters while the work flies out at you      */
/* ------------------------------------------------------------------ */

const THUMB_SPOTS = [
  { left: "6%", top: "18%", w: "13vw", r: -9 },
  { left: "80%", top: "14%", w: "12vw", r: 8 },
  { left: "3%", top: "60%", w: "11vw", r: 6 },
  { left: "84%", top: "58%", w: "13vw", r: -7 },
  { left: "22%", top: "78%", w: "9vw", r: -4 },
  { left: "66%", top: "80%", w: "9vw", r: 5 },
];

function HeroThumb({ piece, i, p }: { piece: WorkPiece; i: number; p: MotionValue<number> }) {
  const s = THUMB_SPOTS[i];
  const dx = (parseFloat(s.left) - 50) * 1.4;
  const dy = (parseFloat(s.top) - 50) * 1.6;
  const x = useTransform(p, [0, 0.85], ["0vw", `${dx}vw`]);
  const y = useTransform(p, [0, 0.85], ["0vh", `${dy}vh`]);
  const scale = useTransform(p, [0, 0.85], [1, 2.8]);
  const rotate = useTransform(p, [0, 0.85], [s.r, s.r * 3]);
  const opacity = useTransform(p, [0.5, 0.85], [1, 0]);
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute hidden md:block"
      style={{ left: s.left, top: s.top, width: s.w, x, y, scale, rotate, opacity }}
    >
      <motion.img
        src={piece.src}
        alt=""
        draggable={false}
        initial={{ opacity: 0, scale: 0.3, rotate: -30 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 90, damping: 14, delay: 0.5 + i * 0.09 }}
        className="block aspect-[4/5] w-full rounded-xl object-cover shadow-[0_40px_70px_-20px_rgba(0,0,0,0.9)] ring-1 ring-[#2641FF]/30"
      />
    </motion.div>
  );
}

function ScatterWord({ word, i, p, accent }: { word: string; i: number; p: MotionValue<number>; accent: boolean }) {
  const dx = (rnd(i) - 0.5) * 120;
  const dy = (rnd(i, 2) - 0.5) * 90;
  const x = useTransform(p, [0.04, 0.8], ["0vw", `${dx}vw`]);
  const y = useTransform(p, [0.04, 0.8], ["0vh", `${dy}vh`]);
  const rotate = useTransform(p, [0.04, 0.8], [0, (rnd(i, 3) - 0.5) * 120]);
  const opacity = useTransform(p, [0.35, 0.8], [1, 0]);
  // no filter at all until the scatter starts: even blur(0px) gives the word its own layer and a faint box
  const filter = useTransform(p, (v) => (v <= 0.1 ? "none" : `blur(${(clamp((v - 0.1) / 0.7) * 12).toFixed(2)}px)`));
  return (
    <motion.span className="inline-block" style={{ x, y, rotate, opacity, filter }}>
      <span className="-mb-[0.18em] inline-block overflow-hidden pb-[0.22em] align-bottom">
        <motion.span
          className={"inline-block " + (accent ? "chrome-text pb-[0.14em] pr-[0.06em] font-light italic" : "")}
          // chrome-text's glow is a drop-shadow that the reveal mask would clip into a visible box
          style={accent ? { filter: "none" } : undefined}
          initial={{ y: "110%", rotate: 8 }}
          animate={{ y: "0%", rotate: 0 }}
          transition={{ duration: 1, delay: 0.2 + i * 0.07, ease: EASE }}
        >
          {word}
        </motion.span>
      </span>
      &nbsp;
    </motion.span>
  );
}

export function ScrollHero({ content, work }: { content: ServiceContent; work: WorkPiece[] }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress: p } = useJsScroll({ target: ref, offset: ["start start", "end end"] });
  const plain = content.headlinePlain.split(" ");
  const accent = content.headlineAccent.split(" ");
  const supportY = useTransform(p, [0, 0.4], ["0vh", "12vh"]);
  const supportO = useTransform(p, [0, 0.3], [1, 0]);
  const numY = useTransform(p, [0, 1], ["0%", "-40%"]);
  const numO = useTransform(p, [0, 0.6], [1, 0]);
  const cue = useTransform(p, [0, 0.08], [1, 0]);
  const glow = useTransform(p, [0, 0.6], [0.6, 1]);

  return (
    <section ref={ref} className="relative h-[130vh] bg-black text-white">
      <div className="sticky top-0 flex h-svh flex-col overflow-hidden px-5 pt-28 md:px-12 md:pt-32">
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ opacity: glow, background: `radial-gradient(60% 55% at 50% 45%, ${content.accentSoft}, transparent 70%)` }}
        />
        {/* giant outlined index number drifting behind */}
        <motion.span
          aria-hidden
          style={{ y: numY, opacity: numO }}
          className="text-outline font-band pointer-events-none absolute -right-[4vw] top-[8vh] text-[42vw] font-black leading-none text-white/[0.06]"
        >
          {String(content.order).padStart(2, "0")}
        </motion.span>

        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: EASE }}
          className="relative z-10 flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.3em] md:text-xs"
        >
          <Link to="/#services" className="group inline-flex items-center gap-2 text-white/55 transition-colors hover:text-white">
            <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" /> All services
          </Link>
          <span style={{ color: content.accent }}>
            {String(content.order).padStart(2, "0")} / {String(services.length).padStart(2, "0")}
            <span className="hidden text-white/35 sm:inline"> — {content.eyebrow}</span>
          </span>
        </motion.div>

        {work.slice(0, 6).map((w, i) => (
          <HeroThumb key={i} piece={w} i={i} p={p} />
        ))}

        <div className="relative z-10 flex flex-1 flex-col items-center justify-center text-center">
          <h1 className="max-w-6xl font-display text-[clamp(2.6rem,8.5vw,8.5rem)] font-black leading-[0.92] tracking-tight">
            {plain.map((w, i) => (
              <ScatterWord key={`p${i}`} word={w} i={i} p={p} accent={false} />
            ))}
            <br className="hidden md:block" />
            {accent.map((w, i) => (
              <ScatterWord key={`a${i}`} word={w} i={i + plain.length} p={p} accent />
            ))}
          </h1>
          <motion.div style={{ y: supportY, opacity: supportO }} className="mt-8 flex flex-col items-center">
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.9 }}
              className="max-w-xl text-sm leading-relaxed text-white/65 md:text-lg"
            >
              {content.heroSupport}
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 1.05 }}
              className="mt-8"
            >
              <GlowButton as="a" href="/#contact" tone="onDark">
                {content.heroCta}
              </GlowButton>
            </motion.div>
          </motion.div>
        </div>

        <motion.div
          style={{ opacity: cue }}
          className="relative z-10 mb-6 flex flex-col items-center gap-2 text-[10px] font-bold uppercase tracking-[0.4em] text-white/50"
        >
          scroll for the work
          <motion.span animate={{ y: [0, 8, 0] }} transition={{ duration: 1.4, repeat: Infinity }}>
            <ArrowDown className="size-4 text-[#2641FF]" />
          </motion.span>
        </motion.div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 2. THE WORK — six highlights fanned in an arch                       */
/* ------------------------------------------------------------------ */

export function WorkArch({ work, title, ratio = 1.5 }: { work: WorkPiece[]; title: [string, string]; ratio?: number }) {
  const photos = work.slice(0, 6);
  return (
    <section id="work" className="relative overflow-hidden bg-black px-5 pt-24 pb-20 text-white md:px-12 md:pt-32 md:pb-28">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[60%] h-[44rem] w-[60rem] max-w-[140vw] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ background: "radial-gradient(closest-side, rgba(38,65,255,0.14), rgba(38,65,255,0.04) 55%, transparent)" }}
      />
      <div className="relative mx-auto flex max-w-6xl flex-col items-center text-center">
        <Kicker>The work / 01</Kicker>
        <h2 className="max-w-xl font-display text-[clamp(1.8rem,4vw,3.4rem)] font-black leading-[0.95] tracking-tight">
          {title[0]} <span className="chrome-text pr-[0.06em] font-light italic">{title[1]}</span>
        </h2>
      </div>
      <ArchFan photos={photos} ratio={ratio} maxW={220} label="Selected work" caption className="relative mt-10 md:mt-14" />
    </section>
  );
}
