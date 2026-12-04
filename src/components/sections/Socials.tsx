import { useCallback, useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useInView } from "motion/react";
import { Instagram, ArrowUpRight, ChevronLeft, ChevronRight, X } from "lucide-react";
import { GlowButton } from "@/components/ui/GlowButton";

const INSTAGRAM_URL = "https://www.instagram.com/shaffedits/";

const base = import.meta.env.BASE_URL;

// Seven photo cards, fanned out like a hand of cards (files in public/socials/).
// The middle card (post-4) is the Shaffedits poster; `contain` shows it whole
// on a matching light background instead of cropping its logo.
const posts: { image?: string; alt: string; contain?: string }[] = [
  { image: `${base}socials/post-1.webp`, alt: "Cloud Apparels shirt mockup" },
  { image: `${base}socials/post-2.webp`, alt: "Cricketeria app icon mockup" },
  { image: `${base}socials/post-3.webp`, alt: "Behind the scenes at a Shaffedits shoot" },
  { image: `${base}socials/post-4.webp`, alt: "Shaffedits — built on ideas, driven by creativity", contain: "#f9f9f9" },
  { image: `${base}socials/post-5.webp`, alt: "Phone in hand showing our work" },
  { image: `${base}socials/post-6.webp`, alt: "JR Dental Clinic ID card mockup" },
  { image: `${base}socials/post-7.webp`, alt: "Lspace phone mockup" },
];

// Card height / width — tall, phone-story shaped cards like an Instagram reel.
const RATIO = 1.7;
const EASE = [0.22, 1, 0.36, 1] as const;
/** Phones and other touch screens: no hover, so cards are picked with a tap / finger slide. */
const STILL_QUERY = "(max-width: 767px), (hover: none)";

/**
 * Touch screens have no hover, so the "pick" is done with a finger instead:
 * tap a card to pick it, or slide a finger sideways across the hand (vertical
 * swipes still scroll the page). Tapping outside the hand puts the card back.
 */
function useTouchPick(
  ref: RefObject<HTMLElement | null>,
  enabled: boolean,
  setPicked: (i: number | null) => void,
) {
  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el) return;
    let down = false;
    const at = (x: number, y: number) => {
      const hit = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-card]");
      return hit && el.contains(hit) ? Number(hit.dataset.card) : null;
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return;
      if (!el.contains(e.target as Node)) setPicked(null);
      else down = true;
    };
    const onMove = (e: PointerEvent) => {
      if (!down || e.pointerType === "mouse") return;
      const i = at(e.clientX, e.clientY);
      if (i !== null) setPicked(i);
    };
    const onUp = () => (down = false);
    document.addEventListener("pointerdown", onDown, { passive: true });
    el.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerup", onUp, { passive: true });
    document.addEventListener("pointercancel", onUp, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointercancel", onUp);
    };
  }, [ref, enabled, setPicked]);
}

/** Card width and spacing that keep the whole fan well inside the screen edges. */
function useFanSize() {
  const calc = () => {
    const vw = window.innerWidth;
    const phone = vw < 640;
    // the fan may use at most ~84% of the screen (max 1100px), leaving room on both sides
    const room = Math.min(vw * (phone ? 0.86 : 0.84), 1100);
    const step = phone ? 0.42 : 0.6; // horizontal step between cards, as a share of card width
    const tilt = phone ? 4 : 6; // degrees per step out from the middle
    // Outer cards pivot at their bottom centre, so a tilted card reaches out by
    // half its width plus its height x sin(tilt). Total fan width in card widths:
    const n = posts.length;
    const outer = (3 * tilt * Math.PI) / 180; // tilt of the outermost card
    const span = (n - 1) * step + Math.cos(outer) + 2 * RATIO * Math.sin(outer);
    const W = Math.round(Math.min(230, Math.max(64, room / span)));
    return { W, step, tilt };
  };
  const [s, setS] = useState(calc);
  useEffect(() => {
    const on = () => setS(calc());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return s;
}

/** Full-screen photo viewer (phones: tap a picked card again). Swipe or arrows for next/previous. */
function PhotoViewer({ index, onClose, onStep }: { index: number; onClose: () => void; onStep: (d: number) => void }) {
  const post = posts[index];
  const startX = useRef<number | null>(null);
  useEffect(() => {
    const lenis = window.__lenis;
    lenis?.stop();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onStep(1);
      if (e.key === "ArrowLeft") onStep(-1);
    };
    window.addEventListener("keydown", key);
    return () => {
      lenis?.start();
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", key);
    };
  }, [onClose, onStep]);

  const arrow =
    "grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/25 bg-black/60 text-white transition-colors hover:bg-white hover:text-black";

  return createPortal(
    <motion.div
      className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-black/95 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] md:p-10"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      onClick={onClose}
      onTouchStart={(e) => (startX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (startX.current === null) return;
        const dx = e.changedTouches[0].clientX - startX.current;
        startX.current = null;
        if (Math.abs(dx) > 50) onStep(dx < 0 ? 1 : -1);
      }}
      role="dialog"
      aria-modal="true"
      aria-label={post.alt}
    >
      <button type="button" onClick={onClose} aria-label="Close photo" className={`${arrow} mb-3 self-end md:absolute md:right-8 md:top-8 md:mb-0`}>
        <X className="h-5 w-5" />
      </button>
      <AnimatePresence mode="wait" initial={false}>
        <motion.img
          key={index}
          src={post.image}
          alt={post.alt}
          draggable={false}
          initial={{ scale: 0.92, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.96, opacity: 0 }}
          transition={{ duration: 0.35, ease: EASE }}
          onClick={(e) => e.stopPropagation()}
          className="min-h-0 max-h-[calc(100svh-9rem)] max-w-full select-none rounded-2xl object-contain md:max-h-[80vh]"
          style={post.contain ? { background: post.contain } : undefined}
        />
      </AnimatePresence>
      <div className="mt-4 flex items-center gap-6" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={() => onStep(-1)} aria-label="Previous photo" className={arrow}>
          <ChevronLeft className="h-5 w-5" />
        </button>
        <span className="text-[10px] uppercase tracking-[0.35em] text-white/50">
          {String(index + 1).padStart(2, "0")} / {String(posts.length).padStart(2, "0")}
        </span>
        <button type="button" onClick={() => onStep(1)} aria-label="Next photo" className={arrow}>
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </motion.div>,
    document.body,
  );
}

export function Socials() {
  const { W, step, tilt } = useFanSize();
  const fanRef = useRef<HTMLUListElement>(null);
  // Phones get the fan as a still picture: no opening animation and no pick-out.
  const [still, setStill] = useState(() => window.matchMedia(STILL_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(STILL_QUERY);
    const on = () => setStill(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  // The fan opens once it scrolls into view.
  const inView = useInView(fanRef, { once: true, amount: 0.25 });
  const open = inView;
  // After the opening deal, cards react with a springy feel.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => setSettled(true), 1200);
    return () => clearTimeout(t);
  }, [open]);
  // The card being "picked" out of the hand (hover, desktop only).
  const [hovered, setPicked] = useState<number | null>(null);
  const picked = hovered;
  useTouchPick(fanRef, still, setPicked);
  // Full-screen photo (phones: tap the picked card again).
  const [viewing, setViewing] = useState<number | null>(null);
  const closeViewer = useCallback(() => setViewing(null), []);
  const stepViewer = useCallback(
    (d: number) => setViewing((v) => (v === null ? v : (v + d + posts.length) % posts.length)),
    [],
  );

  const H = Math.round(W * RATIO);
  const mid = (posts.length - 1) / 2;
  const SPREAD = W * step; // horizontal step between card centres
  const TILT = tilt; // degrees of rotation per step out from the middle
  const DROP = W * 0.06; // how much lower each card sits, growing outwards
  const LIFT = W * 0.5; // how far a picked card rises out of the hand (room kept above the fan)

  return (
    <section
      id="socials"
      aria-labelledby="socials-title"
      className="relative overflow-hidden bg-[#050505] px-6 pt-32 pb-12 text-white md:pt-44"
    >
      <div className="mx-auto max-w-6xl text-center">
        <p className="mb-4 text-xs font-medium uppercase tracking-[0.4em] text-white/50">
          On the Feed / 02c
        </p>
        <h2
          id="socials-title"
          className="font-display text-[clamp(2.2rem,6vw,5rem)] font-black uppercase leading-[0.9] tracking-tight"
        >
          Check us out
          <span className="block italic font-light normal-case text-white/60">on socials</span>
        </h2>
        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="chrome-text mt-6 inline-flex items-center gap-2 text-sm font-semibold tracking-wide"
        >
          @shaffedits <ArrowUpRight className="h-4 w-4 text-white/60" aria-hidden />
        </a>
      </div>

      {/* The fan */}
      <ul
        ref={fanRef}
        className="relative mx-auto mt-10 touch-pan-y md:mt-14"
        style={{ height: LIFT + H + DROP * mid * mid + 24 }}
        aria-label="Latest Instagram posts"
        onMouseLeave={() => setPicked(null)}
      >
        {posts.map((post, i) => {
          const k = i - mid; // -3 … 3
          const isPicked = picked === i;
          // neighbours lean away from the picked card to make room
          const away = picked === null || isPicked ? 0 : Math.sign(i - picked) * W * (Math.abs(i - picked) === 1 ? 0.22 : 0.12);
          const x = k * SPREAD + away;
          const y = isPicked ? -LIFT : k * k * DROP + (picked !== null && !isPicked ? 10 : 0);
          const rotate = isPicked ? 0 : k * TILT;
          const scale = isPicked ? 1.14 : 1;
          return (
            <motion.li
              key={i}
              className="absolute left-1/2 cursor-pointer"
              data-card={i}
              style={{
                top: LIFT,
                width: W,
                height: H,
                marginLeft: -W / 2,
                zIndex: isPicked ? 50 : 10 - Math.round(Math.abs(k) * 2),
                transformOrigin: "50% 100%",
              }}
              initial={{ x: 0, y: 60, rotate: 0, opacity: 0 }}
              animate={open ? { x, y, rotate, scale, opacity: 1 } : undefined}
              transition={
                settled
                  ? { type: "spring", stiffness: 260, damping: 22 }
                  : { duration: 0.9, delay: Math.abs(k) * 0.06, ease: EASE }
              }
              onMouseEnter={still ? undefined : () => setPicked(i)}
              onClick={still ? () => (picked === i && post.image ? setViewing(i) : setPicked(i)) : undefined}
            >
              <div
                className={`relative h-full w-full overflow-hidden border bg-[#0d0d0d] transition-[border-color,box-shadow,filter] duration-300 ${
                  isPicked
                    ? "border-[#2641FF]/70 shadow-[0_40px_80px_-20px_rgba(0,0,0,0.95),0_0_30px_-10px_rgba(38,65,255,0.3)]"
                    : "border-white/10 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.9)]"
                } ${picked !== null && !isPicked ? "brightness-[.6]" : ""}`}
                style={{ borderRadius: W * 0.16 }}
              >
                {post.image ? (
                  <img
                    src={post.image}
                    alt={post.alt}
                    loading="lazy"
                    className={`h-full w-full ${post.contain ? "object-contain" : "object-cover"}`}
                    style={post.contain ? { background: post.contain } : undefined}
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[radial-gradient(circle_at_30%_15%,#262626_0%,#0b0b0b_70%)] text-white/25">
                    <Instagram className="h-6 w-6 md:h-9 md:w-9" aria-hidden />
                    <span className="text-[8px] uppercase tracking-[0.35em] md:text-[10px]">
                      Photo {String(i + 1).padStart(2, "0")}
                    </span>
                  </div>
                )}
                {/* a glint sweeps across the card as it's picked */}
                <span
                  aria-hidden
                  className={`pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 ease-out ${
                    isPicked ? "translate-x-[320%]" : "translate-x-0"
                  }`}
                />
              </div>
            </motion.li>
          );
        })}
      </ul>

      <div className="relative z-20 mt-10 flex justify-center md:mt-14">
        <GlowButton as="a" href={INSTAGRAM_URL}>
          <Instagram className="h-4 w-4" aria-hidden />
          Follow us on Instagram
        </GlowButton>
      </div>

      <AnimatePresence>
        {viewing !== null && <PhotoViewer index={viewing} onClose={closeViewer} onStep={stepViewer} />}
      </AnimatePresence>
    </section>
  );
}
