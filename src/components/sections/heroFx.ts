import { useEffect, useRef, useSyncExternalStore, type RefObject } from "react";

/**
 * Pointer + animation-loop helpers for the interactive hero. Pointer input reacts to the
 * cursor on desktop and to the finger on phones; when nobody is pointing, a
 * "ghost" pointer drifts slowly so the background never looks dead.
 */

export type Ptr = { x: number; y: number; moved: number; taps: { x: number; y: number; t: number }[] };

/** Live pointer position relative to `ref`, from mouse or touch (touch works while scrolling). */
export function usePointer(ref: RefObject<HTMLElement | null>) {
  const p = useRef<Ptr>({ x: 0, y: 0, moved: -1e9, taps: [] });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const at = (cx: number, cy: number) => {
      const r = el.getBoundingClientRect();
      return { x: cx - r.left, y: cy - r.top, inside: cy >= r.top && cy <= r.bottom };
    };
    const set = (cx: number, cy: number) => {
      const a = at(cx, cy);
      if (!a.inside) return;
      p.current.x = a.x;
      p.current.y = a.y;
      p.current.moved = performance.now();
    };
    const mm = (e: PointerEvent) => e.pointerType === "mouse" && set(e.clientX, e.clientY);
    const tm = (e: TouchEvent) => e.touches[0] && set(e.touches[0].clientX, e.touches[0].clientY);
    const down = (e: PointerEvent) => {
      const a = at(e.clientX, e.clientY);
      if (!a.inside) return;
      set(e.clientX, e.clientY);
      p.current.taps.push({ x: a.x, y: a.y, t: performance.now() });
      if (p.current.taps.length > 6) p.current.taps.shift();
    };
    window.addEventListener("pointermove", mm, { passive: true });
    window.addEventListener("touchstart", tm, { passive: true });
    window.addEventListener("touchmove", tm, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    return () => {
      window.removeEventListener("pointermove", mm);
      window.removeEventListener("touchstart", tm);
      window.removeEventListener("touchmove", tm);
      window.removeEventListener("pointerdown", down);
    };
  }, [ref]);
  return p;
}

/** Smoothed pointer: follows the real one, or a slow drifting "ghost" after 2.5s idle. */
export function makeFollower() {
  let sx = -1;
  let sy = -1;
  return (p: Ptr, w: number, h: number, now: number) => {
    const idle = now - p.moved > 2500;
    const tx = idle ? w * (0.5 + 0.34 * Math.sin(now * 0.00027)) : p.x;
    const ty = idle ? h * (0.48 + 0.26 * Math.sin(now * 0.00041 + 1.3)) : p.y;
    if (sx < 0) {
      sx = tx;
      sy = ty;
    }
    const k = idle ? 0.03 : 0.14;
    sx += (tx - sx) * k;
    sy += (ty - sy) * k;
    return { x: sx, y: sy, idle };
  };
}

/** requestAnimationFrame loop that only runs while `ref` is on screen and the tab is visible. */
export function useVisibleLoop(ref: RefObject<HTMLElement | null>, frame: (now: number) => void) {
  const f = useRef(frame);
  f.current = frame;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    let onScreen = true;
    const tick = (now: number) => {
      f.current(now);
      raf = requestAnimationFrame(tick);
    };
    const sync = () => {
      const run = onScreen && !document.hidden;
      if (run && !raf) raf = requestAnimationFrame(tick);
      if (!run && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      sync();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      cancelAnimationFrame(raf);
    };
  }, [ref]);
}
