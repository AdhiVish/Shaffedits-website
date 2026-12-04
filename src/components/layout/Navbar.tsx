import { useState } from "react";
import { createPortal } from "react-dom";
import { NavClassic } from "./nav/NavClassic";
import { NavTakeover } from "./nav/NavTakeover";
import { NavTimeline } from "./nav/NavTimeline";

const VARIANTS = {
  takeover: { label: "A · Takeover", C: NavTakeover },
  timeline: { label: "B · Timeline", C: NavTimeline },
  classic: { label: "Current", C: NavClassic },
} as const;
type Key = keyof typeof VARIANTS;

/**
 * Navigation bar. While the new concepts are being reviewed, local dev shows a
 * small switcher (bottom-left) to flip between them; the live build keeps the
 * current bar until one is chosen.
 */
export function Navbar() {
  const [key, setKey] = useState<Key>(() => {
    if (!import.meta.env.DEV) return "classic";
    const q = new URLSearchParams(window.location.search).get("nav") as Key | null;
    const saved = localStorage.getItem("nav-variant") as Key | null;
    return (q && q in VARIANTS ? q : saved && saved in VARIANTS ? saved : "takeover") as Key;
  });
  const { C } = VARIANTS[key];

  return (
    <>
      <C />
      {import.meta.env.DEV &&
        createPortal(
          <div className="fixed bottom-3 left-3 z-[300] flex gap-1 rounded-full border border-white/15 bg-black/90 p-1 text-[10px] font-bold uppercase tracking-[0.15em] text-white">
            {(Object.keys(VARIANTS) as Key[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setKey(k);
                  localStorage.setItem("nav-variant", k);
                }}
                className={`rounded-full px-3 py-2 ${k === key ? "bg-[#AEFF00] text-[#2641FF]" : "text-white/70"}`}
              >
                {VARIANTS[k].label}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}
