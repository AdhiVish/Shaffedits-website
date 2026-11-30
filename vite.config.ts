import { defineConfig, type Plugin } from "vite";

/**
 * Content Security Policy, added to the built page only (the dev server needs
 * inline scripts for hot reload). Browsers will then only run scripts from this
 * site, load fonts from Google Fonts, and send data only to this site and
 * EmailJS (the contact form). Anything else injected into the page is blocked.
 * If you add analytics (GA4, Meta Pixel…), add its domains here too.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob:",
  "media-src 'self'",
  "connect-src 'self' https://api.emailjs.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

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
  base: "/Shaffedits-website/",
  plugins: [react(), tailwindcss(), tsconfigPaths(), securityHeaders()],
  build: {
    outDir: "dist",
    sourcemap: false,
  },
});
