import { useEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { isPhone } from "@/lib/usePhone";

/**
 * Interactive hero backgrounds (three concepts under review). Each reacts to the
 * cursor on desktop and to the finger on phones; when nobody is pointing, a
 * "ghost" pointer drifts slowly so the background never looks dead.
 */

type Ptr = { x: number; y: number; moved: number; taps: { x: number; y: number; t: number }[] };

/** Live pointer position relative to `ref`, from mouse or touch (touch works while scrolling). */
function usePointer(ref: RefObject<HTMLElement | null>) {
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
function makeFollower() {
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
function useVisibleLoop(ref: RefObject<HTMLElement | null>, frame: (now: number) => void) {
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

/* ------------------------------------------------------------------ A · Dot Field */

function DotField() {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ptr = usePointer(wrap);
  const state = useRef<{ w: number; h: number; dpr: number; ox: Float32Array; oy: Float32Array; dx: Float32Array; dy: Float32Array; vx: Float32Array; vy: Float32Array } | null>(null);
  const follow = useRef(makeFollower());

  useEffect(() => {
    const resize = () => {
      const c = canvas.current;
      const el = wrap.current;
      if (!c || !el) return;
      const phone = isPhone();
      const dpr = Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2);
      const w = el.clientWidth;
      const h = el.clientHeight;
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      const gap = phone ? 22 : 26;
      const cols = Math.ceil(w / gap) + 1;
      const rows = Math.ceil(h / gap) + 1;
      const n = cols * rows;
      const ox = new Float32Array(n);
      const oy = new Float32Array(n);
      const offX = (w - (cols - 1) * gap) / 2;
      const offY = (h - (rows - 1) * gap) / 2;
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          ox[j * cols + i] = offX + i * gap;
          oy[j * cols + i] = offY + j * gap;
        }
      state.current = { w, h, dpr, ox, oy, dx: new Float32Array(n), dy: new Float32Array(n), vx: new Float32Array(n), vy: new Float32Array(n) };
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  useVisibleLoop(wrap, (now) => {
    const s = state.current;
    const ctx = canvas.current?.getContext("2d");
    if (!s || !ctx) return;
    const { w, h, dpr, ox, oy, dx, dy, vx, vy } = s;
    const m = follow.current(ptr.current, w, h, now);
    const R = isPhone() ? 130 : 210;
    const taps = ptr.current.taps.filter((t) => now - t.t < 1400);
    ptr.current.taps = taps;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    // three colour buckets so fillStyle changes only 3 times a frame
    const far: number[] = [];
    const mid: number[] = [];
    const near: number[] = [];
    for (let i = 0; i < ox.length; i++) {
      const px = ox[i] + dx[i];
      const py = oy[i] + dy[i];
      let ax = -dx[i] * 0.05;
      let ay = -dy[i] * 0.05;
      const ex = ox[i] - m.x;
      const ey = oy[i] - m.y;
      const d = Math.sqrt(ex * ex + ey * ey) || 1;
      if (d < R) {
        const f = (1 - d / R) ** 2 * 4;
        ax += (ex / d) * f;
        ay += (ey / d) * f;
      }
      for (const t of taps) {
        const age = now - t.t;
        const r = age * 0.9;
        const tx = ox[i] - t.x;
        const ty = oy[i] - t.y;
        const td = Math.sqrt(tx * tx + ty * ty) || 1;
        const band = Math.abs(td - r);
        if (band < 50) {
          const f = (1 - band / 50) * (1 - age / 1400) * 6;
          ax += (tx / td) * f;
          ay += (ty / td) * f;
        }
      }
      vx[i] = (vx[i] + ax) * 0.84;
      vy[i] = (vy[i] + ay) * 0.84;
      dx[i] += vx[i];
      dy[i] += vy[i];
      const q = d / R;
      (q < 0.55 ? near : q < 1.1 ? mid : far).push(px, py);
    }
    const draw = (arr: number[], size: number, color: string) => {
      ctx.fillStyle = color;
      for (let i = 0; i < arr.length; i += 2) ctx.fillRect(arr[i] - size / 2, arr[i + 1] - size / 2, size, size);
    };
    draw(far, 2, "rgba(255,255,255,0.2)");
    draw(mid, 2.8, "#3a55ff");
    draw(near, 3.4, "#AEFF00");
  });

  return (
    <div ref={wrap} aria-hidden className="pointer-events-none absolute inset-0">
      <canvas ref={canvas} className="h-full w-full" />
    </div>
  );
}

/* ------------------------------------------------------------------ B · Satin Flow */

const FRAG = `
precision mediump float;
uniform vec2 r; uniform float t; uniform vec2 m; uniform float mi;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(h(i), h(i+vec2(1,0)), u.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), u.x), u.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ v += a*n(p); p = p*2.03 + 7.1; a *= 0.5; } return v; }
void main(){
  vec2 p = (gl_FragCoord.xy - 0.5*r) / r.y;
  vec2 mm = (m - 0.5*r) / r.y;
  vec2 d = p - mm;
  float fall = exp(-dot(d,d) * 5.0) * mi;
  p -= d * fall * 0.45;
  float tt = t * 0.05;
  vec2 q = vec2(fbm(p*1.5 + tt), fbm(p*1.5 + vec2(5.2,1.3) - tt));
  vec2 w = vec2(fbm(p*1.5 + 3.0*q + vec2(1.7,9.2) + tt*1.3), fbm(p*1.5 + 3.0*q + vec2(8.3,2.8)));
  float f = fbm(p*1.5 + 3.0*w);
  float sheen = pow(0.5 + 0.5*sin(f*10.0 + w.x*5.0 - t*0.25), 8.0);
  vec3 blue = vec3(0.149, 0.255, 1.0);
  vec3 col = blue * smoothstep(0.35, 1.0, f) * 0.55;
  col += blue * sheen * 0.32 * f;
  col += vec3(0.68, 1.0, 0.0) * sheen * fall * 0.3;
  float vig = smoothstep(1.25, 0.2, length(p * vec2(0.8, 1.0)));
  gl_FragColor = vec4(col * (0.35 + 0.65*vig), 1.0);
}`;

function SatinFlow() {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ptr = usePointer(wrap);
  const follow = useRef(makeFollower());
  const gl = useRef<{ g: WebGLRenderingContext; u: Record<string, WebGLUniformLocation | null>; scale: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const inf = useRef(0);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const g = c.getContext("webgl", { antialias: false, premultipliedAlpha: false });
    if (!g) return setFailed(true);
    const sh = (type: number, src: string) => {
      const s = g.createShader(type)!;
      g.shaderSource(s, src);
      g.compileShader(s);
      return s;
    };
    const prog = g.createProgram()!;
    g.attachShader(prog, sh(g.VERTEX_SHADER, "attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }"));
    g.attachShader(prog, sh(g.FRAGMENT_SHADER, FRAG));
    g.linkProgram(prog);
    if (!g.getProgramParameter(prog, g.LINK_STATUS)) return setFailed(true);
    g.useProgram(prog);
    const buf = g.createBuffer();
    g.bindBuffer(g.ARRAY_BUFFER, buf);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const loc = g.getAttribLocation(prog, "a");
    g.enableVertexAttribArray(loc);
    g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
    // rendered at reduced resolution and stretched: it's soft anyway, and far cheaper
    const scale = isPhone() ? 0.35 : 0.5;
    gl.current = { g, scale, u: { r: g.getUniformLocation(prog, "r"), t: g.getUniformLocation(prog, "t"), m: g.getUniformLocation(prog, "m"), mi: g.getUniformLocation(prog, "mi") } };
    const resize = () => {
      const el = wrap.current;
      if (!el) return;
      c.width = Math.max(1, Math.round(el.clientWidth * scale));
      c.height = Math.max(1, Math.round(el.clientHeight * scale));
      g.viewport(0, 0, c.width, c.height);
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  useVisibleLoop(wrap, (now) => {
    const s = gl.current;
    const el = wrap.current;
    if (!s || !el) return;
    const { g, u, scale } = s;
    const w = el.clientWidth;
    const h = el.clientHeight;
    const m = follow.current(ptr.current, w, h, now);
    inf.current += ((m.idle ? 0.55 : 1) - inf.current) * 0.05;
    g.uniform2f(u.r, g.drawingBufferWidth, g.drawingBufferHeight);
    g.uniform1f(u.t, now / 1000);
    g.uniform2f(u.m, m.x * scale, (h - m.y) * scale);
    g.uniform1f(u.mi, inf.current);
    g.drawArrays(g.TRIANGLES, 0, 3);
  });

  return (
    <div ref={wrap} aria-hidden className="pointer-events-none absolute inset-0">
      {failed ? (
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_60%,rgba(38,65,255,0.35),transparent_70%)]" />
      ) : (
        <canvas ref={canvas} className="h-full w-full" />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ C · Type Spotlight */

const WORDS = ["Branding", "Content", "Social", "Meta Ads", "Websites", "Technical", "Animation", "Strategy"];

function TypeRows({ lit }: { lit: boolean }) {
  return (
    <div className="absolute inset-0 flex flex-col justify-center gap-[1vh]">
      {Array.from({ length: 7 }, (_, row) => {
        const words = [...WORDS.slice(row % WORDS.length), ...WORDS.slice(0, row % WORDS.length)];
        return (
          <div
            key={row}
            className="hero-type-row flex w-max whitespace-nowrap font-band text-[17vw] uppercase leading-[0.95] md:text-[9vw]"
            style={{ animationDirection: row % 2 ? "reverse" : "normal", animationDuration: `${60 + row * 7}s` }}
          >
            {[...words, ...words].map((wd, i) => (
              <span
                key={i}
                className={`px-[0.35em] ${lit ? "" : "text-outline"}`}
                style={lit ? { color: i % 3 === 1 ? "#AEFF00" : "#2641FF" } : { color: "rgba(255,255,255,0.09)" }}
              >
                {wd}
              </span>
            ))}
          </div>
        );
      })}
    </div>
  );
}

function TypeSpotlight() {
  const wrap = useRef<HTMLDivElement>(null);
  const ptr = usePointer(wrap);
  const follow = useRef(makeFollower());
  useVisibleLoop(wrap, (now) => {
    const el = wrap.current;
    if (!el) return;
    const m = follow.current(ptr.current, el.clientWidth, el.clientHeight, now);
    el.style.setProperty("--mx", `${m.x.toFixed(1)}px`);
    el.style.setProperty("--my", `${m.y.toFixed(1)}px`);
  });
  const mask = "radial-gradient(circle var(--rad, 230px) at var(--mx, 50%) var(--my, 50%), #000 0%, rgba(0,0,0,0.5) 45%, transparent 100%)";
  return (
    <div ref={wrap} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden [--rad:150px] md:[--rad:240px]">
      <style>{`
        @keyframes hero-type { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        .hero-type-row { animation: hero-type linear infinite; will-change: transform; }
        @media (prefers-reduced-motion: reduce) { .hero-type-row { animation: none; } }
      `}</style>
      <div className="absolute inset-0 -rotate-[4deg] scale-110">
        <TypeRows lit={false} />
      </div>
      <div className="absolute inset-0" style={{ WebkitMaskImage: mask, maskImage: mask }}>
        <div className="absolute inset-0 -rotate-[4deg] scale-110">
          <TypeRows lit />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ picker */

const VARIANTS = {
  dots: { label: "A · Dot field", C: DotField },
  satin: { label: "B · Satin flow", C: SatinFlow },
  type: { label: "C · Type spotlight", C: TypeSpotlight },
} as const;
type Key = keyof typeof VARIANTS;

/** The interactive background. Local dev shows a switcher (bottom-right) to compare concepts. */
export function HeroBackground() {
  const [key, setKey] = useState<Key>(() => {
    const q = new URLSearchParams(window.location.search).get("hero") as Key | null;
    const saved = import.meta.env.DEV ? (localStorage.getItem("hero-variant") as Key | null) : null;
    return q && q in VARIANTS ? q : saved && saved in VARIANTS ? saved : "dots";
  });
  const { C } = VARIANTS[key];
  return (
    <>
      <C key={key} />
      {import.meta.env.DEV &&
        createPortal(
          <div className="fixed bottom-16 right-3 z-[300] flex gap-1 rounded-full border border-white/15 bg-black/90 p-1 text-[10px] font-bold uppercase tracking-[0.15em] text-white md:bottom-3">
            <span className="px-2 py-2 text-white/40 md:px-3">Hero</span>
            {(Object.keys(VARIANTS) as Key[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setKey(k);
                  localStorage.setItem("hero-variant", k);
                }}
                className={`rounded-full px-3 py-2 ${k === key ? "bg-[#2641FF] text-[#AEFF00]" : "text-white/70"}`}
              >
                <span className="md:hidden">{VARIANTS[k].label.slice(0, 1)}</span>
                <span className="hidden md:inline">{VARIANTS[k].label}</span>
              </button>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}
