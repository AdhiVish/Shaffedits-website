import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Matter from "matter-js";
import { isPhone } from "@/lib/usePhone";
import { HERO_VARIANTS, setHeroVariant, useHeroVariant, usePointer, useVisibleLoop, type HeroKey } from "./heroFx";

/* ------------------------------------------------------------------ A · Sticker pile */

const STICKERS: { label: string; style: string; round?: boolean }[] = [
  { label: "Branding", style: "chrome-bg" },
  { label: "Content", style: "bg-white text-black" },
  { label: "Social", style: "bg-[#AEFF00] text-[#2641FF]" },
  { label: "✦", style: "bg-[#AEFF00] text-[#2641FF]", round: true },
  { label: "Meta Ads", style: "chrome-bg" },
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

/* ------------------------------------------------------------------ C · Scribble */

type Pt = { x: number; y: number; t: number; w: number; brk?: boolean };

/**
 * The cursor (or finger) is a fat marker: lime strokes with a blue offset
 * shadow, like a misprinted sticker, that fade after a couple of seconds.
 */
function Scribble() {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pts = useRef<Pt[]>([]);
  const size = useRef({ w: 0, h: 0, dpr: 1 });
  const ptr = usePointer(wrap);
  const lastMoved = useRef(0);

  useEffect(() => {
    const resize = () => {
      const c = canvas.current;
      const el = wrap.current;
      if (!c || !el) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      size.current = { w: el.clientWidth, h: el.clientHeight, dpr };
      c.width = Math.round(el.clientWidth * dpr);
      c.height = Math.round(el.clientHeight * dpr);
    };
    resize();
    window.addEventListener("resize", resize);
    // finger lifted / mouse left: start a new stroke next time
    const brk = () => {
      const last = pts.current[pts.current.length - 1];
      if (last) last.brk = true;
    };
    window.addEventListener("touchend", brk, { passive: true });
    document.documentElement.addEventListener("mouseleave", brk);
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("touchend", brk);
      document.documentElement.removeEventListener("mouseleave", brk);
    };
  }, []);

  useVisibleLoop(wrap, (now) => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    const { w, h, dpr } = size.current;
    const p = ptr.current;
    const list = pts.current;
    const LIFE = 2200;
    if (p.moved !== lastMoved.current) {
      const prev = list[list.length - 1];
      const fresh = !prev || prev.brk || now - prev.t > 120;
      const dist = prev && !fresh ? Math.hypot(p.x - prev.x, p.y - prev.y) : 0;
      if (fresh || dist > 2) {
        const base = isPhone() ? 12 : 20;
        const width = fresh ? base : Math.max(base * 0.45, Math.min(base * 1.25, base * 1.3 - dist * 0.25));
        list.push({ x: p.x, y: p.y, t: now, w: prev && !fresh ? prev.w * 0.7 + width * 0.3 : width, brk: false });
        if (fresh && prev) prev.brk = true;
      }
      lastMoved.current = p.moved;
    }
    while (list.length && now - list[0].t > LIFE) list.shift();

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const pass = (dx: number, dy: number, color: string) => {
      ctx.strokeStyle = color;
      for (let i = 1; i < list.length; i++) {
        const a = list[i - 1];
        const b = list[i];
        if (a.brk) continue;
        const life = 1 - (now - b.t) / LIFE;
        ctx.globalAlpha = Math.max(0, Math.min(1, life * 1.6));
        ctx.lineWidth = b.w * (0.55 + 0.45 * life);
        ctx.beginPath();
        ctx.moveTo(a.x + dx, a.y + dy);
        ctx.lineTo(b.x + dx, b.y + dy);
        ctx.stroke();
      }
    };
    pass(5, 6, "#2641FF");
    pass(0, 0, "#AEFF00");
    ctx.globalAlpha = 1;
  });

  return (
    <div ref={wrap} aria-hidden className="pointer-events-none absolute inset-0">
      <canvas ref={canvas} className="h-full w-full" />
      <p className="absolute bottom-6 right-6 hidden text-[10px] font-bold uppercase tracking-[0.35em] text-[#AEFF00]/70 md:block">
        ✎ Go on, scribble
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ picker */

/** The interactive layer behind the headline. Local dev shows a switcher (bottom-right). */
export function HeroBackground() {
  const key = useHeroVariant();
  return (
    <>
      {key === "stickers" && <StickerPile />}
      {key === "scribble" && <Scribble />}
      {import.meta.env.DEV &&
        createPortal(
          <div className="fixed bottom-16 right-3 z-[300] flex gap-1 rounded-full border border-white/15 bg-black/90 p-1 text-[10px] font-bold uppercase tracking-[0.15em] text-white md:bottom-3">
            <span className="px-2 py-2 text-white/40 md:px-3">Hero</span>
            {(Object.keys(HERO_VARIANTS) as HeroKey[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setHeroVariant(k)}
                className={`rounded-full px-3 py-2 ${k === key ? "bg-[#2641FF] text-[#AEFF00]" : "text-white/70"}`}
              >
                <span className="md:hidden">{HERO_VARIANTS[k].slice(0, 1)}</span>
                <span className="hidden md:inline">{HERO_VARIANTS[k]}</span>
              </button>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}
