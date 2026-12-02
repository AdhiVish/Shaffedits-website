import { useEffect, useRef } from "react";

const base = import.meta.env.BASE_URL;

/** Work shown inside the logo, in strip order (portrait and landscape mixed so it reads like a reel). */
const REEL = ["h01", "h04", "h02", "h08", "h05", "h03", "h10", "h06", "h09", "h07"];

/**
 * A slow, endless film strip of client work. The parent masks it with the
 * Shaffedits logo, so the work only shows through the letters.
 * The list is doubled and slid by -50%, so the loop is seamless.
 * Only `transform` animates (see .logo-reel in index.css), so it stays on the compositor.
 */
export function ReelStrip() {
  return (
    <div className="logo-reel flex h-full w-max gap-[0.35vw]">
      {[...REEL, ...REEL].map((s, i) => (
        <img
          key={i}
          src={`${base}showcase/${s}.webp`}
          alt=""
          draggable={false}
          decoding="async"
          className="block h-full w-auto max-w-none shrink-0 object-cover"
        />
      ))}
    </div>
  );
}

/** CSS for a layer that only shows its content through the logo's letterforms. */
export const logoMask = (src: string) => ({
  WebkitMaskImage: `url(${src})`,
  maskImage: `url(${src})`,
  WebkitMaskSize: "100% 100%",
  maskSize: "100% 100%",
  WebkitMaskRepeat: "no-repeat",
  maskRepeat: "no-repeat",
});

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Camera viewfinder framing the hero: corner brackets, a blinking REC dot,
 * a running timecode and a couple of camera readouts. Purely decorative.
 * Phones: REC + timecode move to the bottom corners (the top is taken by the
 * nav and the eyebrow), and the camera readouts are dropped.
 */
export function Viewfinder() {
  const tcRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const t0 = performance.now();
    const id = window.setInterval(() => {
      const el = tcRef.current;
      // no point ticking once the hero is well off screen
      if (!el || window.scrollY > window.innerHeight * 2) return;
      const ms = performance.now() - t0;
      const s = Math.floor(ms / 1000);
      el.textContent = `00:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}:${pad(Math.floor(ms / 40) % 25)}`;
    }, 80);
    return () => clearInterval(id);
  }, []);

  const corner = "absolute h-5 w-5 border-white/35 md:h-10 md:w-10";
  const label = "absolute flex items-center gap-2 text-[9px] font-medium uppercase tracking-[0.3em] text-white/45 md:text-[10px]";

  return (
    <div className="absolute inset-x-3 bottom-5 top-[8.5rem] md:inset-x-16 md:bottom-8 md:top-28 lg:inset-x-20">
      <span className={`${corner} left-0 top-0 border-l border-t`} />
      <span className={`${corner} right-0 top-0 border-r border-t`} />
      <span className={`${corner} bottom-0 left-0 border-b border-l`} />
      <span className={`${corner} bottom-0 right-0 border-b border-r`} />

      <span className={`${label} bottom-1.5 left-9 md:bottom-auto md:left-14 md:top-3`}>
        <span className="vf-rec h-1.5 w-1.5 rounded-full bg-[#AEFF00] md:h-2 md:w-2" />
        Rec
      </span>
      <span ref={tcRef} className={`${label} bottom-1.5 right-9 tabular-nums md:bottom-auto md:right-14 md:top-3`}>
        00:00:00:00
      </span>
      <span className={`${label} bottom-3 left-14 hidden md:flex`}>4K · 25 fps</span>
      <span className={`${label} bottom-3 right-14 hidden md:flex`}>
        ISO 400 · f/1.8
      </span>
    </div>
  );
}
