import { useCallback, useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useInView } from "motion/react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

/** One photo in the fan. `contain` shows it whole on that background colour instead of cropping it. */
export type FanPhoto = { src: string; alt: string; contain?: string };

const EASE = [0.22, 1, 0.36, 1] as const;
/** Phones and other touch screens: no hover, so cards are picked with a tap / finger slide. */
export const STILL_QUERY = "(max-width: 767px), (hover: none)";

export function useStill() {
  const [still, setStill] = useState(() => window.matchMedia(STILL_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(STILL_QUERY);
    const on = () => setStill(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return still;
}

/**
 * Touch screens have no hover, so the "pick" is done with a finger instead:
 * tap a card to pick it, or slide a finger sideways across the hand (vertical
 * swipes still scroll the page). Tapping outside the hand puts the card back.
 */
export function useTouchPick(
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
function useFanSize(n: number, ratio: number, maxW: number) {
  const calc = () => {
    const vw = window.innerWidth;
    const phone = vw < 640;
    // the fan may use at most ~84% of the screen (max 1100px), leaving room on both sides
    const room = Math.min(vw * (phone ? 0.86 : 0.84), 1100);
    const step = phone ? 0.42 : 0.6; // horizontal step between cards, as a share of card width
    const tilt = phone ? 4 : 6; // degrees per step out from the middle
    // Outer cards pivot at their bottom centre, so a tilted card reaches out by
    // half its width plus its height x sin(tilt). Total fan width in card widths:
    const outer = (((n - 1) / 2) * tilt * Math.PI) / 180;
    const span = (n - 1) * step + Math.cos(outer) + 2 * ratio * Math.sin(outer);
    const W = Math.round(Math.min(maxW, Math.max(64, room / span)));
    return { W, step, tilt };
  };
  const [s, setS] = useState(calc);
  useEffect(() => {
    const on = () => setS(calc());
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, ratio, maxW]);
  return s;
}

/** Full-screen photo viewer. Swipe or arrows for next/previous. */
export function PhotoViewer({
  photos,
  index,
  onClose,
  onStep,
}: {
  photos: FanPhoto[];
  index: number;
  onClose: () => void;
  onStep: (d: number) => void;
}) {
  const post = photos[index];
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
          src={post.src}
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
          {String(index + 1).padStart(2, "0")} / {String(photos.length).padStart(2, "0")}
        </span>
        <button type="button" onClick={() => onStep(1)} aria-label="Next photo" className={arrow}>
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </motion.div>,
    document.body,
  );
}

/**
 * Photos fanned out in an arch like a hand of cards. Desktop: hover picks a card
 * out, click opens it full screen. Touch: tap / slide to pick, tap again to open.
 * The fan deals itself out when it scrolls into view (or as soon as it mounts, if
 * it's already on screen).
 */
export function ArchFan({
  photos,
  ratio = 1.7,
  maxW = 230,
  label,
  caption = false,
  className = "",
}: {
  photos: FanPhoto[];
  /** card height / width */
  ratio?: number;
  maxW?: number;
  label: string;
  /** show "Client · piece" under the fan for the picked card */
  caption?: boolean;
  className?: string;
}) {
  const n = photos.length;
  const { W, step, tilt } = useFanSize(n, ratio, maxW);
  const fanRef = useRef<HTMLUListElement>(null);
  const still = useStill();
  const open = useInView(fanRef, { once: true, amount: 0.25 });
  // After the opening deal, cards react with a springy feel.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => setSettled(true), 1200);
    return () => clearTimeout(t);
  }, [open]);
  const [picked, setPicked] = useState<number | null>(null);
  useTouchPick(fanRef, still, setPicked);
  const [viewing, setViewing] = useState<number | null>(null);
  const closeViewer = useCallback(() => setViewing(null), []);
  const stepViewer = useCallback((d: number) => setViewing((v) => (v === null ? v : (v + d + n) % n)), [n]);

  const H = Math.round(W * ratio);
  const mid = (n - 1) / 2;
  const SPREAD = W * step; // horizontal step between card centres
  const DROP = W * 0.06; // how much lower each card sits, growing outwards
  const LIFT = W * 0.5; // how far a picked card rises out of the hand (room kept above the fan)
  const [client, ...rest] = (picked !== null ? photos[picked].alt : "").split(" · ");

  return (
    <div className={className}>
      <ul
        ref={fanRef}
        className="relative mx-auto touch-pan-y"
        style={{ height: LIFT + H + DROP * mid * mid + 24 }}
        aria-label={label}
        onMouseLeave={() => setPicked(null)}
      >
        {photos.map((post, i) => {
          const k = i - mid;
          const isPicked = picked === i;
          // neighbours lean away from the picked card to make room
          const away = picked === null || isPicked ? 0 : Math.sign(i - picked) * W * (Math.abs(i - picked) === 1 ? 0.22 : 0.12);
          const x = k * SPREAD + away;
          const y = isPicked ? -LIFT : k * k * DROP + (picked !== null && !isPicked ? 10 : 0);
          const rotate = isPicked ? 0 : k * tilt;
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
              onClick={() => (still && picked !== i ? setPicked(i) : setViewing(i))}
            >
              <div
                className={`relative h-full w-full overflow-hidden border bg-[#0d0d0d] transition-[border-color,box-shadow,filter] duration-300 ${
                  isPicked
                    ? "border-[#2641FF]/70 shadow-[0_40px_80px_-20px_rgba(0,0,0,0.95),0_0_30px_-10px_rgba(38,65,255,0.3)]"
                    : "border-white/10 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.9)]"
                } ${picked !== null && !isPicked ? "brightness-[.6]" : ""}`}
                style={{ borderRadius: W * 0.16 }}
              >
                <img
                  src={post.src}
                  alt={post.alt}
                  loading="lazy"
                  draggable={false}
                  className={`h-full w-full ${post.contain ? "object-contain" : "object-cover"}`}
                  style={post.contain ? { background: post.contain } : undefined}
                />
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

      {caption && (
        <div className="relative z-20 mt-6 h-12 overflow-hidden text-center" aria-live="polite">
          <AnimatePresence mode="wait">
            {picked !== null ? (
              <motion.div
                key={picked}
                initial={{ y: "100%", opacity: 0 }}
                animate={{ y: "0%", opacity: 1 }}
                exit={{ y: "-100%", opacity: 0 }}
                transition={{ duration: 0.3, ease: EASE }}
              >
                <p className="truncate font-display text-lg font-bold md:text-xl">{client}</p>
                <p className="truncate text-[11px] uppercase tracking-[0.25em] text-white/50">{rest.join(" · ") || "Selected work"}</p>
              </motion.div>
            ) : (
              <motion.p
                key="hint"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="pt-3 text-[10px] uppercase tracking-[0.3em] text-white/40"
              >
                {still ? "Tap a card to pick it, tap again to open" : "Hover a card, click to open"}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      )}

      <AnimatePresence>
        {viewing !== null && <PhotoViewer photos={photos} index={viewing} onClose={closeViewer} onStep={stepViewer} />}
      </AnimatePresence>
    </div>
  );
}
