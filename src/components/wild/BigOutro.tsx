import { useRef } from "react";
import { motion, useTransform, type MotionValue } from "motion/react";
import { FaWhatsapp } from "react-icons/fa";
import { useJsScroll } from "@/components/wild/useJsScroll";
import { useIsPhone } from "@/lib/usePhone";

const WHATSAPP_URL = `https://wa.me/918807705502?text=${encodeURIComponent("Hi Shaffedits! I have an idea")}`;

const LINES = ["GOT AN", "IDEA?"];

// stable pseudo-random numbers so every letter falls differently
const rand = (seed: number) => {
  const x = Math.sin(seed * 999.7) * 10000;
  return x - Math.floor(x);
};

function Letter({ ch, seed, progress }: { ch: string; seed: number; progress: MotionValue<number> }) {
  const start = rand(seed) * 0.25;
  const end = start + 0.35 + rand(seed + 1) * 0.15;
  const y = useTransform(progress, [start, end], [`${-120 - rand(seed + 2) * 80}vh`, "0vh"]);
  const rotate = useTransform(progress, [start, end], [(rand(seed + 3) - 0.5) * 360, (rand(seed + 4) - 0.5) * 14]);
  return (
    <motion.span
      style={{ y, rotate }}
      whileHover={{ scaleY: 1.35, color: "#2641FF", transition: { type: "spring", stiffness: 500, damping: 10 } }}
      className="inline-block origin-bottom"
    >
      {ch === " " ? " " : ch}
    </motion.span>
  );
}

/** The letters rain down and land as you scroll into the contact form. */
export function BigOutro() {
  const ref = useRef<HTMLElement>(null);
  const phone = useIsPhone();
  const { scrollYProgress } = useJsScroll({ target: ref, offset: phone ? ["start end", "end end"] : ["start start", "end end"] });
  const sub = useTransform(scrollYProgress, [0.6, 0.85], [0, 1]);
  const subY = useTransform(scrollYProgress, [0.6, 0.85], ["40px", "0px"]);
  // the button only takes clicks once it has faded in
  const ctaEvents = useTransform(sub, (v) => (v > 0.6 ? "auto" : "none"));
  let seed = 1;

  return (
    <section ref={ref} data-rail-light className="relative h-[150vh] md:h-[220vh] bg-white text-black">
      <div className="sticky top-0 flex h-svh flex-col items-center justify-center overflow-hidden px-2 text-center md:px-4">
        <h2 aria-label="Got an idea?" className="font-display text-[clamp(4rem,28vw,20rem)] font-black md:text-[clamp(4rem,19vw,20rem)] leading-[0.82] tracking-tight">
          {LINES.map((line) => (
            <span key={line} aria-hidden className="block whitespace-nowrap">
              {line.split("").map((ch) => (
                <Letter key={seed} ch={ch} seed={seed++} progress={scrollYProgress} />
              ))}
            </span>
          ))}
        </h2>
        <motion.p style={{ opacity: sub, y: subY }} className="mt-6 max-w-md text-sm font-medium text-[#2641FF] md:mt-8 md:text-xl">
          Good. Let's make it loud. Tell us about it below ↓
        </motion.p>
        <motion.a
          href={WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          style={{ opacity: sub, y: subY, pointerEvents: ctaEvents }}
          className="group mt-6 inline-flex items-center gap-2.5 rounded-full bg-black px-6 py-3 text-[11px] font-bold md:mt-8 md:gap-3 md:px-8 md:py-4 md:text-sm uppercase tracking-[0.14em] text-white shadow-[0_18px_40px_-14px_rgba(0,0,0,0.6)] transition-transform duration-300 hover:-translate-y-0.5 hover:scale-105"
        >
          <FaWhatsapp className="size-4 md:size-5 text-[#25D366] transition-transform duration-300 group-hover:rotate-12" aria-hidden />
          Chat us on WhatsApp
        </motion.a>
      </div>
    </section>
  );
}
