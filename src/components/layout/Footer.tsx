import { useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { openCookieSettings } from "./CookieConsent";
import { BUSINESS } from "@/data/seo";
import { motion, useTransform } from "motion/react";
import { useJsScroll } from "@/components/wild/useJsScroll";
import logoWhite from "@/assets/logo-white.png";

/** The big footer logo: a dim copy, with the solid white one sweeping in across it as you reach the bottom. */
function FillLogo() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress: p } = useJsScroll({ target: ref, offset: ["start end", "end end"] });
  const clip = useTransform(p, [0.1, 1], ["inset(0 100% 0 0)", "inset(0 0% 0 0)"]);
  const y = useTransform(p, [0, 1], [60, 0]);
  return (
    <motion.div ref={ref} style={{ y }} className="relative mx-auto mt-14 max-w-6xl">
      <img
        src={logoWhite}
        alt="Shaffedits"
        loading="lazy"
        draggable={false}
        className="block h-auto w-full select-none opacity-[0.12]"
      />
      <motion.img
        src={logoWhite}
        alt=""
        aria-hidden
        loading="lazy"
        draggable={false}
        style={{ clipPath: clip }}
        className="absolute inset-0 block h-auto w-full select-none"
      />
    </motion.div>
  );
}

export function Footer() {
  const year = new Date().getFullYear();
  const { pathname } = useLocation();
  const isHome = pathname === "/";
  const resolveHref = (href: string) =>
    href.startsWith("#") && !isHome ? `/${href}` : href;

  return (
    <footer className="border-t border-white/10 bg-black px-6 py-14 text-white/60">
      <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-3">
        <div>
          <p className="max-w-xs text-sm">
            Creative agency in Chennai, building brands people remember since {BUSINESS.foundingDate}.
          </p>
          {/* name, address, phone: keep exactly as on the Google Business Profile */}
          <address className="mt-5 max-w-xs text-sm not-italic leading-relaxed text-white/50">
            {BUSINESS.street},<br />
            {BUSINESS.city}, {BUSINESS.region} {BUSINESS.postalCode}
            <span className="mt-2 block">Mon – Sat, 9am – 6pm</span>
          </address>
        </div>
        <div className="text-sm">
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.3em] text-white/40">Explore</p>
          <ul className="space-y-2">
            <li><Link to="/about" className="hover:text-white">About</Link></li>
            <li><Link to={resolveHref("#services")} className="hover:text-white">Services</Link></li>
            <li><Link to={resolveHref("#work")} className="hover:text-white">Work</Link></li>
            <li><Link to={resolveHref("#team")} className="hover:text-white">Team</Link></li>
            <li><Link to={resolveHref("#contact")} className="hover:text-white">Contact</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.3em] text-white/40">Contact</p>
          <ul className="space-y-2">
            <li><a href="mailto:hi@shaffedits.com" target="_blank" rel="noopener noreferrer" className="hover:text-white">Email</a></li>
            <li><a href="tel:+918807705502" target="_blank" rel="noopener noreferrer" className="hover:text-white">WhatsApp</a></li>
            <li><a href="https://www.instagram.com/shaffedits/" target="_blank" rel="noopener noreferrer" className="hover:text-white">Instagram</a></li>
            <li><a href="https://www.linkedin.com/company/shaffedits/" target="_blank" rel="noopener noreferrer" className="hover:text-white">LinkedIn</a></li>
            <li><a href="https://www.youtube.com/@ShaffEdits." target="_blank" rel="noopener noreferrer" className="hover:text-white">YouTube</a></li>
          </ul>
        </div>
      </div>
      {/* the full white logo, as wide as the divider line below it; it fills in as you scroll down */}
      <FillLogo />
      <div className="mx-auto mt-12 flex max-w-6xl flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 text-xs text-white/40 md:flex-row md:items-center">
        <p>© {year} Shaffedits. All rights reserved.</p>
        <p>Designed and Developed by{" "} <Link to="/" className="transition-colors hover:text-white">
          ShaffEdits
        </Link>.
        </p>
        <p>Creative agency — Made with intention.</p>
        <p className="flex gap-4">
          <Link to="/privacy" className="transition-colors hover:text-white">Privacy Policy</Link>
          <button type="button" onClick={openCookieSettings} className="transition-colors hover:text-white">Cookie settings</button>
        </p>
      </div>
    </footer>
  );
}
