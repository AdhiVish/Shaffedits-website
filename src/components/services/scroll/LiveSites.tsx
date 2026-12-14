import { motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { EASE, Kicker } from "./WorkScenes";

interface LiveSite {
  name: string;
  kind: string;
  url: string;
  domain: string;
  img: string;
}

const base = `${import.meta.env.BASE_URL}portfolio/live-sites/`;

const SITES: LiveSite[] = [
  { name: "Lspace Interiors", kind: "Interior design studio", url: "https://lspace.in/", domain: "lspace.in", img: "lspace.webp" },
  { name: "Cloud Apparels", kind: "E-commerce store", url: "https://cloudapparels.in/", domain: "cloudapparels.in", img: "cloudapparels.webp" },
  { name: "Tree Pulp & Co", kind: "Digital marketing agency", url: "https://treepulpandco.com/", domain: "treepulpandco.com", img: "treepulp.webp" },
  { name: "Cricketeria", kind: "E-commerce store", url: "https://cricketeria.de/", domain: "cricketeria.de", img: "cricketeria.webp" },
  { name: "True Connectz", kind: "HR & recruitment firm", url: "https://trueconnectz.com/", domain: "trueconnectz.com", img: "trueconnectz.webp" },
];

/** Website page only: the live client sites, each with a "Visit website" button. */
export function LiveSites() {
  return (
    <section id="live-sites" className="relative bg-black px-5 pb-24 pt-8 text-white md:px-12 md:pb-32">
      <div className="mx-auto max-w-6xl">
        <div className="mb-10 flex flex-col items-center text-center md:mb-14">
          <Kicker>Live sites / 01b</Kicker>
          <h2 className="max-w-3xl font-display text-[clamp(1.8rem,4vw,3.4rem)] font-black leading-[0.95] tracking-tight">
            Live, working, <span className="chrome-text pr-[0.06em] font-light italic">and yours to click.</span>
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-2 md:gap-8">
          {SITES.map((s, i) => (
            <motion.article
              key={s.domain}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-10% 0px" }}
              transition={{ duration: 0.9, delay: (i % 2) * 0.12, ease: EASE }}
              className={`group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] transition-colors duration-300 hover:border-[#2641FF]/60 md:rounded-3xl ${
                i === SITES.length - 1 && SITES.length % 2 === 1 ? "md:col-span-2 md:mx-auto md:w-[calc(50%-1rem)]" : ""
              }`}
            >
              {/* browser frame */}
              <div className="flex items-center gap-3 border-b border-white/10 bg-white/[0.04] px-4 py-2.5">
                <span className="flex gap-1.5" aria-hidden>
                  <span className="size-2.5 rounded-full bg-white/20" />
                  <span className="size-2.5 rounded-full bg-white/20" />
                  <span className="size-2.5 rounded-full bg-white/20" />
                </span>
                <span className="flex-1 truncate rounded-full bg-black/40 px-3 py-1 text-center text-[11px] text-white/45">
                  {s.domain}
                </span>
              </div>
              <div className="relative aspect-[16/10] overflow-hidden">
                <img
                  src={base + s.img}
                  alt={`${s.name} website homepage`}
                  width={1440}
                  height={900}
                  loading="lazy"
                  decoding="async"
                  className="size-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
              </div>
              <div className="flex flex-col items-start gap-4 p-5 sm:flex-row sm:items-center sm:justify-between md:p-6">
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-black md:text-xl">{s.name}</h3>
                  <p className="text-xs uppercase tracking-[0.2em] text-white/45">{s.kind}</p>
                </div>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Visit the ${s.name} website (opens in a new tab)`}
                  className="chrome-bg inline-flex w-full shrink-0 items-center justify-center gap-2 sm:w-auto rounded-full px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.18em] transition-transform duration-300 hover:-translate-y-0.5"
                >
                  Visit website
                  <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
