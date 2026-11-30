/**
 * SEO source of truth: every page's title + description, and the business
 * details Google reads (structured data). Used in two places:
 *  - at runtime by <SEOHead> (src/components/services/SEOHead.tsx)
 *  - at build time by vite.config.ts, which writes a static HTML copy of each
 *    page with these tags baked in (so crawlers and link previews see them
 *    without running JavaScript), plus sitemap.xml and robots.txt.
 * Keep this file free of imports so vite.config.ts can load it.
 *
 * Keywords (from the boss's list, 2026-11-30) are mapped to the page that
 * should rank for them. "Near me" searches are won by the Google Business
 * Profile + matching name/address/phone, not by repeating "near me" here.
 */

export type PageSeo = { title: string; description: string };

export const PAGES: Record<string, PageSeo> = {
  // creative agency / digital marketing agency / best creative agency / content creation agency Chennai
  "/": {
    title: "Shaffedits | Creative & Digital Marketing Agency in Chennai",
    description:
      "Shaffedits is a creative and digital marketing agency in Chennai for branding, content creation, video & reels editing, social media, Meta ads and websites. Trusted by 40+ brands since 2021.",
  },
  "/about": {
    title: "About Shaffedits | Creative Agency in Chennai Since 2021",
    description:
      "Meet Shaffedits, a Chennai creative agency founded in 2021. One team for branding, content, video editing, social media, ads and web, for brands in Chennai and worldwide.",
  },
  // branding agency in Chennai
  "/services/branding-design": {
    title: "Branding Agency in Chennai | Shaffedits",
    description:
      "Brand strategy, logos, visual identity and packaging from Shaffedits, a branding agency in Chennai. Identities built to be remembered and to scale across every platform.",
  },
  // content creation agency, video editing services/company Chennai, reels editing, Instagram reels agency
  "/services/content-creation-animation": {
    title: "Content Creation, Video & Reels Editing in Chennai | Shaffedits",
    description:
      "Content creation, video editing and Instagram reels editing in Chennai. Shaffedits shoots, edits and animates short-form content for brands in Chennai and worldwide.",
  },
  // social media marketing agency / social media management services Chennai, content agency for startups
  "/services/social-media-management": {
    title: "Social Media Marketing & Management Agency in Chennai | Shaffedits",
    description:
      "Social media management services in Chennai: strategy, content calendars, reels, community management and reporting. Shaffedits grows brand and startup accounts that convert.",
  },
  // ad creative agency for D2C brands
  "/services/meta-ads": {
    title: "Meta Ads & Ad Creative Agency in Chennai | Shaffedits",
    description:
      "Meta (Facebook & Instagram) ads from Chennai: campaign strategy, audience research, scroll-stopping ad creatives and testing. An ad creative agency for D2C brands and startups.",
  },
  "/services/website-design-development": {
    title: "Website Design & Development in Chennai | Shaffedits",
    description:
      "Fast, modern websites designed and built in Chennai by Shaffedits. Brand-first design, smooth animation, mobile-ready, and set up to be found on Google.",
  },
  // motion graphics studio Chennai
  "/services/technical-graphics-animation": {
    title: "Motion Graphics & Technical Animation Studio in Chennai | Shaffedits",
    description:
      "Motion graphics, 3D and technical animation from Shaffedits in Chennai. Product explainers and graphics that make complex ideas easy to see.",
  },
  "/privacy": {
    title: "Privacy & Cookie Policy | Shaffedits",
    description: "How Shaffedits collects, uses and protects personal data, and how this website uses cookies.",
  },
};

/** Business details. Keep the address EXACTLY as on the Google Business Profile. */
export const BUSINESS = {
  name: "Shaffedits",
  foundingDate: "2021",
  phone: "+91-88077-05502",
  email: "hi@shaffedits.com",
  street: "New No. 47, SPS 2nd Street, Ganapathy Colony, Royapettah",
  city: "Chennai",
  region: "Tamil Nadu",
  postalCode: "600086",
  country: "IN",
  hours: { days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], opens: "09:00", closes: "18:00" },
  social: [
    "https://www.instagram.com/shaffedits/",
    "https://www.linkedin.com/company/shaffedits/",
    "https://www.youtube.com/@ShaffEdits.",
  ],
  services: [
    "Branding & Design",
    "Content Creation",
    "Video Editing",
    "Reels Editing",
    "Social Media Management",
    "Meta Ads",
    "Website Design & Development",
    "Motion Graphics & Animation",
  ],
};

/** Structured data (JSON-LD) for every page: the business + the website's name. */
export function structuredData(siteUrl: string) {
  const b = BUSINESS;
  return [
    {
      "@context": "https://schema.org",
      "@type": "ProfessionalService",
      "@id": `${siteUrl}/#business`,
      name: b.name,
      description: PAGES["/"].description,
      url: `${siteUrl}/`,
      logo: `${siteUrl}/icon-512.png`,
      image: `${siteUrl}/og-image.png`,
      telephone: b.phone,
      email: b.email,
      foundingDate: b.foundingDate,
      priceRange: "₹₹",
      address: {
        "@type": "PostalAddress",
        streetAddress: b.street,
        addressLocality: b.city,
        addressRegion: b.region,
        postalCode: b.postalCode,
        addressCountry: b.country,
      },
      areaServed: [{ "@type": "City", name: "Chennai" }, "Worldwide"],
      openingHoursSpecification: [
        { "@type": "OpeningHoursSpecification", dayOfWeek: b.hours.days, opens: b.hours.opens, closes: b.hours.closes },
      ],
      sameAs: b.social,
      knowsAbout: b.services,
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Creative services",
        itemListElement: b.services.map((s) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: s } })),
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      name: b.name,
      url: `${siteUrl}/`,
      publisher: { "@id": `${siteUrl}/#business` },
    },
  ];
}
