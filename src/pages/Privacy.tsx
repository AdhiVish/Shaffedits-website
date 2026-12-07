import { openCookieSettings } from "@/components/layout/CookieConsent";
import { SEOHead } from "@/components/services/SEOHead";

/** Privacy & Cookie Policy. DRAFT: have it checked by a legal adviser before relying on it. */
export default function Privacy() {
  return (
    <section className="bg-black px-6 pb-28 pt-40 text-white md:pt-48">
      <SEOHead path="/privacy" />
      <div className="mx-auto max-w-3xl">
        <p className="mb-4 text-xs font-medium uppercase tracking-[0.4em] text-white/50">Legal</p>
        <h1 className="font-display text-[clamp(2.2rem,6vw,4.5rem)] font-black leading-[0.95] tracking-tight">
          Privacy & <span className="font-light italic text-white/60">cookies</span>
        </h1>
        <p className="mt-6 text-sm text-white/40">Last updated: 30 November 2026</p>

        <div className="mt-12 space-y-10 text-[15px] leading-relaxed text-white/70 [&_h2]:mb-3 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-black [&_h2]:text-white [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">
          <div>
            <h2>Who we are</h2>
            <p>
              Shaffedits is a creative agency. This policy explains what personal data we collect through this website,
              why, and what you can ask us to do with it. Questions: <a className="text-white underline" href="mailto:hi@shaffedits.com">hi@shaffedits.com</a>.
            </p>
          </div>

          <div>
            <h2>What we collect</h2>
            <ul>
              <li>What you send through the enquiry form: your name, email, phone number and message.</li>
              <li>Analytics data (pages visited, device and browser type), only if you accept analytics cookies.</li>
            </ul>
          </div>

          <div>
            <h2>How we use it</h2>
            <p>
              We use enquiry details only to reply to you and prepare a proposal. We never sell your data, and we don't
              add you to mailing lists without your consent. Enquiries are delivered to our inbox through Cloudflare
              and Resend (an email delivery service), which process them on our behalf. To block spam, the form uses
              Cloudflare Turnstile, a privacy-friendly security check that does not use cookies for advertising.
            </p>
          </div>

          <div>
            <h2>How long we keep it</h2>
            <p>
              We keep enquiries for as long as needed to respond and, if we work together, for the length of the
              project and our legal record-keeping duties. You can ask us to delete them sooner.
            </p>
          </div>

          <div>
            <h2>Your rights</h2>
            <p>
              You can ask to see, correct or delete the personal data we hold about you, or withdraw your consent, at
              any time by emailing <a className="text-white underline" href="mailto:hi@shaffedits.com">hi@shaffedits.com</a>.
              These rights apply under India's Digital Personal Data Protection Act, 2023, and, for visitors in the EU
              or UK, the GDPR.
            </p>
          </div>

          <div id="cookies" className="scroll-mt-32">
            <h2>Cookies</h2>
            <ul>
              <li>
                <span className="text-white">Essential</span>: your cookie choice, and a short timer that stops the
                contact form being sent repeatedly. These are stored in your browser and never leave it.
              </li>
              <li>
                <span className="text-white">Analytics</span>: Google Analytics (loaded through Google Tag Manager), only
                if you press Accept in the cookie banner. It helps us understand which pages are useful. We don't use
                it for advertising, and you can switch it off at any time.
              </li>
            </ul>
            <button
              type="button"
              onClick={openCookieSettings}
              className="mt-5 rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white hover:text-black"
            >
              Change cookie settings
            </button>
          </div>

          <div>
            <h2>Security</h2>
            <p>
              The site is served over HTTPS, has no logins or customer database, and the enquiry form is protected
              against automated spam.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
