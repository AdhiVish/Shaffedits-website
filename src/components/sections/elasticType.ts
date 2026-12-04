import { useEffect, type RefObject } from "react";
import { isPhone } from "@/lib/usePhone";

/**
 * Elastic headline: every letter (spans marked data-el-ch) is pushed away by the
 * cursor or finger, tilts and turns lime while displaced, then springs home.
 * A click/tap anywhere in the hero bursts the letters outward from that point.
 */
export function useElasticType(rootRef: RefObject<HTMLElement | null>, stageRef: RefObject<HTMLElement | null>, on: boolean) {
  useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    if (!on || !root || !stage) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const chars = [...root.querySelectorAll<HTMLElement>("[data-el-ch]")];
    const n = chars.length;
    const dx = new Float32Array(n), dy = new Float32Array(n), vx = new Float32Array(n), vy = new Float32Array(n), rot = new Float32Array(n);
    const lit = new Uint8Array(n);
    let px = -1e4, py = -1e4, moved = false, raf = 0, still = 0;
    const R = isPhone() ? 90 : 150;
    const burst: { x: number; y: number }[] = [];

    const point = (x: number, y: number) => {
      px = x;
      py = y;
      moved = true;
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const mm = (e: PointerEvent) => e.pointerType === "mouse" && point(e.clientX, e.clientY);
    const tm = (e: TouchEvent) => e.touches[0] && point(e.touches[0].clientX, e.touches[0].clientY);
    const down = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect();
      if (e.clientY < r.top || e.clientY > r.bottom || (e.target as HTMLElement).closest("a,button")) return;
      burst.push({ x: e.clientX, y: e.clientY });
      if (!raf) raf = requestAnimationFrame(tick);
    };

    function tick() {
      raf = 0;
      let energy = 0;
      for (let i = 0; i < n; i++) {
        const el = chars[i];
        const r = el.getBoundingClientRect();
        // rest centre = current box centre minus our own offset
        const cx = r.left + r.width / 2 - dx[i];
        const cy = r.top + r.height / 2 - dy[i];
        let ax = -dx[i] * 0.09, ay = -dy[i] * 0.09;
        if (moved) {
          const ex = cx + dx[i] - px, ey = cy + dy[i] - py;
          const d = Math.hypot(ex, ey) || 1;
          if (d < R) {
            const f = (1 - d / R) ** 2 * 7;
            ax += (ex / d) * f;
            ay += (ey / d) * f;
          }
        }
        for (const b of burst) {
          const ex = cx - b.x, ey = cy - b.y;
          const d = Math.max(40, Math.hypot(ex, ey));
          const f = Math.min(38, 14000 / d / 12);
          vx[i] += (ex / d) * f;
          vy[i] += (ey / d) * f - 6;
        }
        vx[i] = (vx[i] + ax) * 0.8;
        vy[i] = (vy[i] + ay) * 0.8;
        dx[i] += vx[i];
        dy[i] += vy[i];
        rot[i] = rot[i] * 0.85 + vx[i] * 1.6;
        const off = Math.hypot(dx[i], dy[i]);
        energy += off + Math.abs(vx[i]) + Math.abs(vy[i]);
        el.style.transform = off < 0.05 && Math.abs(rot[i]) < 0.05 ? "" : `translate(${dx[i].toFixed(1)}px, ${dy[i].toFixed(1)}px) rotate(${rot[i].toFixed(1)}deg)`;
        const want = off > 8 ? 1 : 0;
        if (want !== lit[i]) {
          lit[i] = want;
          el.style.color = want ? "#AEFF00" : "";
          el.style.webkitTextFillColor = want ? "#AEFF00" : "";
        }
      }
      burst.length = 0;
      // keep running while letters are moving or the pointer is still around
      still = energy < 0.5 ? still + 1 : 0;
      if (still < 30) raf = requestAnimationFrame(tick);
    }

    window.addEventListener("pointermove", mm, { passive: true });
    window.addEventListener("touchstart", tm, { passive: true });
    window.addEventListener("touchmove", tm, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", mm);
      window.removeEventListener("touchstart", tm);
      window.removeEventListener("touchmove", tm);
      window.removeEventListener("pointerdown", down);
      chars.forEach((c) => {
        c.style.transform = "";
        c.style.color = "";
        c.style.webkitTextFillColor = "";
      });
    };
  }, [rootRef, stageRef, on]);
}
