import { defineConfig, type Plugin } from "vite";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { PAGES, structuredData } from "./src/data/seo";

/**
 * Content Security Policy, added to the built page only (the dev server needs
 * inline scripts for hot reload). Browsers will then only run scripts from this
 * site, load fonts from Google Fonts, and send data only to this site and
 * the contact-form Worker; Cloudflare Turnstile (bot check) may load its script and frame. Anything else injected into the page is blocked.
 * If you add analytics (GA4, Meta Pixel…), add its domains here too.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self' https://challenges.cloudflare.com https://www.googletagmanager.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob: https://*.google-analytics.com https://*.googletagmanager.com",
  "media-src 'self'",
  "connect-src 'self' https://shaffedits-contact.falling-hat-a1f2.workers.dev https://challenges.cloudflare.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-src https://challenges.cloudflare.com",
  "upgrade-insecure-requests",
].join("; ");

/**
 * The site's public address. Link previews (WhatsApp, LinkedIn, X…) need full
 * URLs, so they're built from this. CHANGE to "https://shaffedits.com" (and set
 * `base` to "/") when the site moves to the custom domain.
 */
const SITE_URL = "https://shaffedits.com";

/** Link-preview tags: black card with the white Shaffedits logo (public/og-image.png). */
function linkPreview(): Plugin {
  const img = `${SITE_URL}/og-image.png`;
  const tags: [string, string, string][] = [
    ["property", "og:url", `${SITE_URL}/`],
    ["property", "og:image", img],
    ["property", "og:image:width", "1200"],
    ["property", "og:image:height", "630"],
    ["property", "og:image:alt", "Shaffedits logo"],
    ["name", "twitter:image", img],
  ];
  return {
    name: "link-preview",
    transformIndexHtml: () =>
      tags.map(([k, v, content]) => ({ tag: "meta", attrs: { [k]: v, content }, injectTo: "head" as const })),
  };
}

const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/**
 * SEO at build time (src/data/seo.ts is the source):
 *  - every page gets the business + website structured data (JSON-LD)
 *  - each route gets its own static HTML copy (e.g. dist/about.html) with its
 *    title, description, canonical and link-preview tags baked in. GitHub Pages
 *    serves /about from about.html with a 200, instead of the 404 fallback.
 *  - sitemap.xml and robots.txt
 */
function seoPages(): Plugin {
  let outDir = "dist";
  return {
    name: "seo-pages",
    apply: "build",
    configResolved: (c) => {
      outDir = c.build.outDir;
    },
    transformIndexHtml: () => [
      { tag: "link", attrs: { rel: "canonical", href: `${SITE_URL}/` }, injectTo: "head" },
      ...structuredData(SITE_URL).map((d) => ({
        tag: "script",
        attrs: { type: "application/ld+json" },
        children: JSON.stringify(d),
        injectTo: "head" as const,
      })),
    ],
    closeBundle() {
      const shell = readFileSync(join(outDir, "index.html"), "utf8");
      for (const [path, { title, description }] of Object.entries(PAGES)) {
        if (path === "/") continue;
        const url = `${SITE_URL}${path}`;
        const t = esc(title);
        const d = esc(description);
        const html = shell
          .replace(/<title>[^<]*<\/title>/, `<title>${t}</title>`)
          .replace(/(<meta\s+name="description"\s+content=")[^"]*/, `$1${d}`)
          .replace(/(<meta property="og:title" content=")[^"]*/, `$1${t}`)
          .replace(/(property="og:description"\s+content=")[^"]*/, `$1${d}`)
          .replace(/(<meta name="twitter:title" content=")[^"]*/, `$1${t}`)
          .replace(/(name="twitter:description"\s+content=")[^"]*/, `$1${d}`)
          .replace(/(<meta property="og:url" content=")[^"]*/, `$1${url}`)
          .replace(/(<link rel="canonical" href=")[^"]*/, `$1${url}`);
        const file = join(outDir, `${path.slice(1)}.html`);
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, html);
      }
      const today = new Date().toISOString().slice(0, 10);
      const urls = Object.keys(PAGES)
        .filter((p) => p !== "/privacy")
        .map((p) => `  <url><loc>${SITE_URL}${p === "/" ? "/" : p}</loc><lastmod>${today}</lastmod></url>`)
        .join("\n");
      writeFileSync(
        join(outDir, "sitemap.xml"),
        `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`,
      );
      writeFileSync(join(outDir, "robots.txt"), `User-agent: *
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`);
    },
  };
}

function securityHeaders(): Plugin {
  return {
    name: "security-meta",
    apply: "build",
    transformIndexHtml: () => [
      { tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: CSP }, injectTo: "head-prepend" },
      { tag: "meta", attrs: { name: "referrer", content: "strict-origin-when-cross-origin" }, injectTo: "head-prepend" },
    ],
  };
}
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  // GitHub Pages project site: https://adhivish.github.io/Shaffedits-website/
  // If you move to a custom domain (e.g. shaffedits.com), change this back to "/".
  base: "/",
  plugins: [react(), tailwindcss(), tsconfigPaths(), securityHeaders(), linkPreview(), seoPages()],
  build: {
    outDir: "dist",
    sourcemap: false,
  },
});
