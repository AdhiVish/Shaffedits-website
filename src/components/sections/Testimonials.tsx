import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useInView } from "motion/react";
import { ChevronLeft, ChevronRight, Quote } from "lucide-react";

// Real client reviews (supplied 2026-12-14), in the order the client gave them.
const items = [
  {
    quote:
      "Working with Shaff Edits has been a breeze from day one till now. They have literally handled everything from our branding and website to content creation and social media management. They always find creative ways to offer solutions to our problems. We are enjoying the collaboration, and we would totally recommend Shaff Edits to others.",
    company: "Lspace",
    kind: "Interior design & construction",
  },
  {
    quote:
      "Shaff Edits designed our official logo in such an interesting and professional way. We are so happy that we reached out to them for our branding needs. Now, we are also collaborating with them for content creation and social media management. Very excited indeed!",
    company: "Found 47",
    kind: "Event organising space",
  },
  {
    quote:
      "They have done excellent branding and content creation work for us, and we are totally happy to have them as our creative agency. We would totally recommend them with confidence.",
    company: "Purple Curve",
    kind: "Designer brand",
  },
  {
    quote:
      "They have given their best so far in terms of our e-commerce website, branding, social media, and content creation. They went out of their way to help us creatively. Looking forward to more collaborations in the future.",
    company: "Cloud Apparels",
    kind: "Clothing",
  },
  {
    quote:
      "We collaborated with Shaff Edits, and they totally met our expectations with all the reels they created for us.",
    company: "Untangle",
    kind: "Board room cafe",
  },
];

/** How long each review stays up before the slideshow moves on. */
const SLIDE_MS = 9000;

export function Testimonials() {
  const [i, setI] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const still = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const running = inView && !hovered && !tabHidden && !still;

  const next = () => setI((v) => (v + 1) % items.length);
  const prev = () => setI((v) => (v - 1 + items.length) % items.length);
  const t = items[i];

  // Slideshow: move on by itself. Any change of slide (auto or arrows/dots) restarts the timer;
  // it pauses while the review text is hovered, off screen, or when the tab is in the background.
  // Time left on the current slide survives a pause, so it stays in step with the filling dot.
  const left = useRef(SLIDE_MS);
  useEffect(() => {
    left.current = SLIDE_MS; // a new slide always gets the full time
  }, [i]);
  useEffect(() => {
    if (!running) return;
    const started = performance.now();
    const timer = window.setTimeout(next, left.current);
    return () => {
      clearTimeout(timer);
      left.current = Math.max(0, left.current - (performance.now() - started));
    };
  }, [i, running]);
  useEffect(() => {
    const on = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, []);

  return (
    <section id="reviews"
      ref={ref}
      className="bg-black px-6 pt-28 pb-14 text-white md:py-40"
    >
      <div className="mx-auto max-w-4xl text-center">
        <p className="mb-6 text-xs font-bold uppercase tracking-[0.4em] text-[#2641FF]">
          Client Reviews / 05
        </p>
        <span className="chrome-bg mx-auto mb-8 grid size-14 place-items-center rounded-full">
          <Quote className="h-6 w-6 fill-current" strokeWidth={1.5} />
        </span>
        {/* only hovering the review itself pauses it (the section fills the screen, so a resting cursor would always pause it) */}
        <div className="relative min-h-55" onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
          <AnimatePresence mode="wait">
            <motion.blockquote
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.5 }}
              className="font-display text-xl font-medium leading-snug tracking-tight md:text-3xl"
            >
              "{t.quote}"
              <footer className="mt-10 text-sm font-normal not-italic text-white/60">
                <span className="mx-auto mb-5 block h-px w-12 bg-[#2641FF]" />
                <span className="font-semibold text-[#2641FF]">{t.company}</span>
                <span className="mt-1 block text-xs uppercase tracking-[0.2em] text-white/45">{t.kind}</span>
              </footer>
            </motion.blockquote>
          </AnimatePresence>
        </div>
        <div className="mt-12 flex items-center justify-center gap-4">
          <button
            aria-label="Previous testimonial"
            onClick={prev}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 transition-colors hover:border-[#2641FF] hover:bg-[#2641FF] hover:text-[#AEFF00]"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="flex gap-2">
            {items.map((_, idx) => (
              <button
                key={idx}
                aria-label={`Go to review ${idx + 1}`}
                aria-current={idx === i ? "true" : undefined}
                onClick={() => setI(idx)}
                className={`relative h-1.5 overflow-hidden rounded-full transition-all ${idx === i ? "w-10 bg-white/25" : "w-2 bg-white/30"}`}
              >
                {/* the active dot fills up until the next review */}
                {idx === i && (
                  <span
                    key={i}
                    className="absolute inset-y-0 left-0 w-full origin-left rounded-full bg-[#2641FF]"
                    style={{
                      animation: still ? undefined : `review-fill ${SLIDE_MS}ms linear forwards`,
                      animationPlayState: running ? "running" : "paused",
                      transform: still ? "scaleX(1)" : undefined,
                    }}
                  />
                )}
              </button>
            ))}
          </div>
          <button
            aria-label="Next testimonial"
            onClick={next}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 transition-colors hover:border-[#2641FF] hover:bg-[#2641FF] hover:text-[#AEFF00]"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </section>
  );
}
