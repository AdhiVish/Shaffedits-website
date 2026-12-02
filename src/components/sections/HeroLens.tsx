import { useEffect, useRef } from "react";
import { useIsPhone } from "@/lib/usePhone";

const base = import.meta.env.BASE_URL;

/** The hidden wall of work under the hero (only ever seen through the lens). */
const TILES = [
  "h01", "a01", "h04", "h02", "a02", "h05",
  "a03", "h08", "h03", "a04", "h06", "h10",
  "a05", "h07", "a06", "h09", "a07", "a08",
];

/**
 * The hero "loupe": a round lens that reveals a wall of client work hidden
 * under the black hero. Desktop: it follows the cursor. Phones (and desktop
 * before the mouse moves): it drifts on its own along a slow CSS path.
 *
 * Both the lens and the wall inside it move with `translate` only (the wall
 * moves the opposite way so it stays pinned to the screen), so it all runs
 * on the compositor; nothing repaints as it moves. See .hero-lens in index.css.
 */
export function HeroLens() {
  const phone = useIsPhone();
  const lensRef = useRef<HTMLDivElement>(null);
  const wallRef = useRef<HTMLDivElement>(null);
  const tiles = phone ? TILES.slice(0, 12) : TILES;

  useEffect(() => {
    const lens = lensRef.current;
    const wall = wallRef.current;
    if (!lens || !wall) return;
    if (window.matchMedia("(hover: none), (pointer: coarse)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let x = 0;
    let y = 0;
    let tx = 0;
    let ty = 0;
    let raf = 0;
    let manual = false;

    const loop = () => {
      x += (tx - x) * 0.12;
      y += (ty - y) * 0.12;
      if (Math.abs(tx - x) < 0.3 && Math.abs(ty - y) < 0.3) {
        x = tx;
        y = ty;
        raf = 0;
      }
      lens.style.translate = `${x}px ${y}px`;
      wall.style.translate = `${-x}px ${-y}px`;
      if (raf) raf = requestAnimationFrame(loop);
    };

    const onMove = (e: PointerEvent) => {
      // only while the hero is pinned on screen
      if (window.scrollY > window.innerHeight) return;
      if (!manual) {
        // take over from the drifting animation exactly where it is, so there's no jump
        const [cx, cy] = getComputedStyle(lens).translate.split(" ").map(parseFloat);
        x = cx || 0;
        y = cy || 0;
        lens.classList.add("lens-manual");
        wall.classList.add("lens-manual");
        manual = true;
      }
      const half = lens.offsetWidth / 2;
      tx = e.clientX - half;
      ty = e.clientY - half;
      if (!raf) raf = requestAnimationFrame(loop);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={lensRef} aria-hidden className="hero-lens pointer-events-none">
      <div ref={wallRef} className="hero-lens-wall grid brightness-[0.78] grid-cols-3 grid-rows-4 gap-1 md:grid-cols-6 md:grid-rows-3">
        {tiles.map((s) => (
          <img
            key={s}
            src={`${base}showcase/${s}.webp`}
            alt=""
            draggable={false}
            decoding="async"
            className="h-full w-full object-cover"
          />
        ))}
      </div>
      {/* lens rim + crosshair */}
      <span className="absolute inset-0 rounded-full ring-2 ring-inset ring-[#2641FF]" />
      <span className="absolute left-1/2 top-1/2 h-3 w-px -translate-x-1/2 -translate-y-1/2 bg-[#AEFF00]" />
      <span className="absolute left-1/2 top-1/2 h-px w-3 -translate-x-1/2 -translate-y-1/2 bg-[#AEFF00]" />
    </div>
  );
}
