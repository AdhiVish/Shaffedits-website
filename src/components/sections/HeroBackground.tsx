import { useEffect, useRef } from "react";
import Matter from "matter-js";
import { isPhone } from "@/lib/usePhone";
import { useVisibleLoop } from "./heroFx";

/* ------------------------------------------------------------------ A · Sticker pile */

// Phones show the first 7, so the mix up front covers every colour.
const STICKERS: { label: string; style: string; round?: boolean }[] = [
  { label: "Branding", style: "chrome-bg" },
  { label: "Design", style: "bg-white text-black" },
  { label: "Social", style: "bg-[#AEFF00] text-[#2641FF]" },
  { label: "Graphics", style: "border-2 border-white bg-black text-white" },
  { label: "✦", style: "bg-[#AEFF00] text-[#2641FF]", round: true },
  { label: "Meta Ads", style: "chrome-bg" },
  { label: "Content", style: "bg-white text-black" },
  { label: "Websites", style: "border-2 border-white text-white bg-black" },
  { label: "Animation", style: "bg-white text-black" },
  { label: "★", style: "chrome-bg", round: true },
  { label: "Strategy", style: "bg-[#AEFF00] text-[#2641FF]" },
  { label: "Reels", style: "chrome-bg" },
  { label: "Technical", style: "border-2 border-[#2641FF] text-white bg-black" },
  { label: "✱", style: "bg-white text-[#2641FF]", round: true },
];

/**
 * Chunky service stickers drop into the hero and pile up at the bottom. Grab and
 * throw them (desktop), tap to flick them up (phones), click empty space to blast.
 */
function StickerPile() {
  const wrap = useRef<HTMLDivElement>(null);
  const els = useRef<HTMLDivElement[]>([]);
  const sim = useRef<{ engine: Matter.Engine; bodies: Matter.Body[]; drag: Matter.Constraint | null; last: number } | null>(null);

  useEffect(() => {
    let undo = () => {};
    let dead = false;
    // measure the stickers only once their font is in, so the bodies match the pills
    (document.fonts?.ready ?? Promise.resolve()).then(() => {
      if (!dead) undo = setup();
    });
    return () => {
      dead = true;
      undo();
    };
  }, []);

  function setup() {
    const el = wrap.current;
    if (!el) return () => {};
    const phone = isPhone();
    const W = el.clientWidth;
    const H = el.clientHeight;
    const engine = Matter.Engine.create({ gravity: { x: 0, y: 1.1 } });
    const t = 400;
    const walls = [
      Matter.Bodies.rectangle(W / 2, H + t / 2, W * 3, t, { isStatic: true }),
      Matter.Bodies.rectangle(-t / 2, H / 2 - H, t, H * 4, { isStatic: true }),
      Matter.Bodies.rectangle(W + t / 2, H / 2 - H, t, H * 4, { isStatic: true }),
    ];
    const list = phone ? STICKERS.slice(0, 7) : STICKERS;
    const bodies = list.map((s, i) => {
      const node = els.current[i];
      const w = node.offsetWidth;
      const h = node.offsetHeight;
      const x = W * (0.12 + 0.76 * ((i * 0.618) % 1));
      const y = -h - i * (phone ? 90 : 120) - 40;
      const opts = { restitution: 0.35, friction: 0.4, frictionAir: 0.012, angle: (((i * 37) % 30) - 15) * (Math.PI / 180) };
      return s.round
        ? Matter.Bodies.circle(x, y, w / 2, opts)
        : Matter.Bodies.rectangle(x, y, w, h, { ...opts, chamfer: { radius: h / 2 - 1 } });
    });
    Matter.Composite.add(engine.world, [...walls, ...bodies]);
    sim.current = { engine, bodies, drag: null, last: 0 };

    const local = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top, inside: e.clientY >= r.top && e.clientY <= r.bottom };
    };
    const down = (e: PointerEvent) => {
      const p = local(e);
      if (!p.inside || (e.target as HTMLElement).closest("a,button")) return;
      const hit = Matter.Query.point(bodies, p)[0];
      if (e.pointerType !== "mouse") {
        // touch: flick the sticker you tapped (or everything near the tap) upward
        bodies.forEach((b) => {
          const dx = b.position.x - p.x;
          const dy = b.position.y - p.y;
          const d = Math.hypot(dx, dy);
          if (b === hit || d < 140) Matter.Body.setVelocity(b, { x: dx * 0.06 + (Math.random() - 0.5) * 6, y: -14 - Math.random() * 6 });
        });
        return;
      }
      if (hit) {
        e.preventDefault(); // no text selection while dragging
        const c = Matter.Constraint.create({
          pointA: { x: p.x, y: p.y },
          bodyB: hit,
          pointB: { x: p.x - hit.position.x, y: p.y - hit.position.y },
          stiffness: 0.2,
          damping: 0.1,
          length: 0,
        });
        Matter.Composite.add(engine.world, c);
        sim.current!.drag = c;
        document.body.style.cursor = "grabbing";
      } else {
        bodies.forEach((b) => {
          const dx = b.position.x - p.x;
          const dy = b.position.y - p.y;
          const d = Math.max(60, Math.hypot(dx, dy));
          const f = Math.min(30, 5200 / d);
          Matter.Body.setVelocity(b, { x: b.velocity.x + (dx / d) * f, y: b.velocity.y + (dy / d) * f - 4 });
        });
      }
    };
    const move = (e: PointerEvent) => {
      const s = sim.current;
      if (!s?.drag) return;
      const p = local(e);
      s.drag.pointA = { x: p.x, y: p.y };
    };
    const up = () => {
      const s = sim.current;
      if (!s?.drag) return;
      Matter.Composite.remove(engine.world, s.drag);
      s.drag = null;
      document.body.style.cursor = "";
    };
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      document.body.style.cursor = "";
      Matter.Engine.clear(engine);
      sim.current = null;
    };
  }

  useVisibleLoop(wrap, (now) => {
    const s = sim.current;
    if (!s) return;
    const dt = s.last ? Math.min(32, now - s.last) : 16;
    s.last = now;
    Matter.Engine.update(s.engine, dt);
    s.bodies.forEach((b, i) => {
      const node = els.current[i];
      if (!node) return;
      node.style.transform = `translate(${b.position.x - node.offsetWidth / 2}px, ${b.position.y - node.offsetHeight / 2}px) rotate(${b.angle}rad)`;
    });
  });

  const list = typeof window !== "undefined" && isPhone() ? STICKERS.slice(0, 7) : STICKERS;
  return (
    <div ref={wrap} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {list.map((s, i) => (
        <div
          key={s.label}
          ref={(n) => {
            if (n) els.current[i] = n;
          }}
          className={`absolute left-0 top-0 flex select-none items-center justify-center font-band uppercase leading-none will-change-transform ${s.style} ${
            s.round
              ? "size-12 rounded-full text-2xl md:size-24 md:text-5xl"
              : "h-10 rounded-full px-4 text-base md:h-[4.5rem] md:px-8 md:text-[2.1rem]"
          }`}
          style={{ transform: "translate(-999px,-999px)" }}
        >
          {s.label}
        </div>
      ))}
    </div>
  );
}

/** The interactive layer behind the headline: the sticker pile. */
export function HeroBackground() {
  return <StickerPile />;
}
