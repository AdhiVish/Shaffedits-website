import { lazy, Suspense, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ContactError, TURNSTILE_SITE_KEY, sendContactEnquiry } from "@/lib/contactEmail";
import { checkSpam, recordSend } from "@/lib/spamGuard";
import { Instagram, Linkedin, Youtube, CheckCircle2, AlertCircle } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { GlowButton } from "../ui/GlowButton";
import { Turnstile, type TurnstileHandle } from "../ui/Turnstile";
import "react-phone-input-2/lib/style.css";

// Lazy-loaded: react-phone-input-2 bundles country/flag data (~490KB) that
// isn't needed for first paint since this is a below-the-fold form field.
const PhoneInput = lazy(() => import("react-phone-input-2"));

const schema = z.object({
  name: z.string().trim().min(2, "Please tell us your name").max(80),
  email: z.string().trim().email("Enter a valid email").max(160),
  phone: z.string().trim().min(6, "Enter a valid phone").max(30),
  message: z.string().trim().min(10, "Give us a little more context").max(1500),
  consent: z.boolean().refine((v) => v, "Please confirm you've read the privacy policy"),
});
type FormData = z.infer<typeof schema>;

export function ContactCTA() {
  const [state, setState] = useState<"idle" | "sending" | "success" | "error" | "cooldown" | "captcha">("idle");
  // Cloudflare Turnstile token (empty until the check passes)
  const [token, setToken] = useState("");
  const turnstile = useRef<TurnstileHandle>(null);
  // spam protection (see lib/spamGuard): hidden honeypot field + time since the form appeared
  const [honeypot, setHoneypot] = useState("");
  const startedAt = useRef(Date.now());
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      message: "",
      consent: false,
    },
  });
  const phone = watch("phone");

  const onSubmit = async (data: FormData) => {
    const verdict = checkSpam({ honeypot, startedAt: startedAt.current, message: data.message });
    if (verdict === "bot") {
      // look like it worked, so the bot learns nothing
      setState("success");
      reset();
      return;
    }
    if (verdict === "cooldown") {
      setState("cooldown");
      return;
    }
    if (!token) {
      setState("captcha");
      return;
    }
    setState("sending");
    try {
      await sendContactEnquiry({
        name: data.name,
        email: data.email,
        phone: data.phone,
        message: data.message,
        token,
        company_website: honeypot,
      });
      recordSend();
      setState("success");
      reset();
    } catch (err) {
      console.error("Contact form send failed:", err);
      const code = err instanceof ContactError ? err.code : "";
      setState(code === "rate" ? "cooldown" : code === "captcha" ? "captcha" : "error");
    } finally {
      // a token works once; get a fresh one for any next send
      turnstile.current?.reset();
    }
  };

  return (
    <section id="contact" className="relative overflow-hidden bg-black px-6 py-28 text-white md:py-40">
      <div className="mx-auto grid max-w-6xl gap-16 md:grid-cols-12">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.7 }}
          className="md:col-span-5"
        >
          <p className="mb-6 text-xs font-medium uppercase tracking-[0.4em] text-[#2641FF]">
            Contact / 06
          </p>
          <h2 className="font-display text-[clamp(2.25rem,5.5vw,4.5rem)] font-black leading-[0.95] tracking-tight">
            Ready to build something <span className="chrome-text italic font-light pr-[0.08em]">remarkable</span>?
          </h2>
          <p className="mt-6 text-lg text-white/70">
            Your brand deserves impact. Let's create work that people remember and
            businesses grow from.
          </p>
          <div className="mt-6 flex gap-3">
            {[
              { href: "https://wa.me/918807705502", Icon: FaWhatsapp, label: "WhatsApp"}, 
              { href: "https://www.instagram.com/shaffedits/", Icon: Instagram, label: "Instagram" },
              { href: "https://www.linkedin.com/company/shaffedits/", Icon: Linkedin, label: "LinkedIn" },
              { href: "https://www.youtube.com/@ShaffEdits.", Icon: Youtube, label: "YouTube" },
            ].map(({ href, Icon, label }) => (
              <a
                key={label}
                aria-label={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[#2641FF]/50 text-white/80 transition-colors hover:border-[#2641FF] hover:bg-[#2641FF] hover:text-[#AEFF00]"
              >
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>
        </motion.div>

        <motion.form
          id="form"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.7, delay: 0.1 }}
          onSubmit={handleSubmit(onSubmit)}
          className="relative md:col-span-7"
          noValidate
        >
          <p className="mb-8 text-sm text-white/60">
            Or simply fill out the enquiry form and our team will get back to you within
            one business day.
          </p>
          <div className="grid gap-6 sm:grid-cols-2">
            <Field label="Name" error={errors.name?.message}>
              <input {...register("name")} className={inputCls} placeholder="Your name" autoComplete="name" />
            </Field>
            <Field label="Email" error={errors.email?.message}>
              <input {...register("email")} type="email" className={inputCls} placeholder="sample@email.com" autoComplete="email" />
            </Field>
            <Field
              label="Phone"
              error={errors.phone?.message}
              className="sm:col-span-2"
            >
              <Suspense fallback={<div className="phone-container h-12" />}>
                <PhoneInput
                  country="in"
                  value={phone}
                  enableSearch
                  onChange={(value) =>
                    setValue("phone", value, { shouldValidate: true })
                  }
                  inputProps={{
                    name: "phone",
                    autoComplete: "tel",
                  }}
                  containerClass="phone-container"
                  inputClass="phone-input"
                  buttonClass="phone-button"
                  dropdownClass="phone-dropdown"
                />
              </Suspense>
            </Field>
            <Field label="Message" error={errors.message?.message} className="sm:col-span-2">
              <textarea {...register("message")} rows={5} maxLength={1500} className={inputCls} placeholder="Tell us about your brand & goals" />
            </Field>
          </div>

          {/* honeypot: hidden from people (and screen readers), bots fill it in */}
          <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label>
              Company website
              <input
                type="text"
                name="company_website"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </label>
          </div>

          <label className="mt-8 flex cursor-pointer items-start gap-3 text-sm text-white/60">
            <input type="checkbox" {...register("consent")} className="mt-0.5 h-4 w-4 shrink-0 accent-[#2641FF]" />
            <span>
              I agree that Shaffedits may use these details to reply to my enquiry, as described in the{" "}
              <Link to="/privacy" className="text-white underline underline-offset-2 hover:text-[#AEFF00]">
                Privacy Policy
              </Link>
              .
            </span>
          </label>
          {errors.consent?.message && <p className="mt-2 text-xs text-red-300">{errors.consent.message}</p>}

          <div className="mt-6">
            <Turnstile ref={turnstile} siteKey={TURNSTILE_SITE_KEY} onToken={setToken} />
          </div>

          <div className="mt-10 flex flex-col items-start gap-6 sm:flex-row sm:items-center">
            <GlowButton type="submit" disabled={state === "sending"} tone="lime">
              {state === "sending" ? "Sending…" : "Book a call"}
            </GlowButton>
            {state === "success" && (
              <p role="status" className="flex items-center gap-2 text-sm text-white">
                <CheckCircle2 className="h-4 w-4 text-[#AEFF00]" />
                Thanks — we'll be in touch within one business day.
              </p>
            )}
            {state === "cooldown" && (
              <p role="alert" className="flex items-center gap-2 text-sm text-white/80">
                <AlertCircle className="h-4 w-4" />
                You've just sent us a message. Please wait a minute, or reach us on WhatsApp.
              </p>
            )}
            {state === "captcha" && (
              <p role="alert" className="flex items-center gap-2 text-sm text-white/80">
                <AlertCircle className="h-4 w-4" />
                Please complete the quick security check above, then send again.
              </p>
            )}
            {state === "error" && (
              <p role="alert" className="flex items-center gap-2 text-sm text-white/80">
                <AlertCircle className="h-4 w-4" />
                Something went wrong. Please email{" "}
                <a href="mailto:hi@shaffedits.com" className="underline">
                  hi@shaffedits.com
                </a>{" "}
                directly.
              </p>
            )}
          </div>
        </motion.form>
      </div>
    </section>
  );
}

const inputCls =
  "w-full border-b border-white/20 bg-transparent px-0 py-3 text-white placeholder:text-white/30 focus:border-[#2641FF] focus:outline-none";

function Field({
  label,
  error,
  className,
  children,
}: {
  label: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={`flex flex-col gap-2 ${className ?? ""}`}>
      <span className="text-xs font-medium uppercase tracking-[0.25em] text-[#2641FF]">{label}</span>
      {children}
      {error && <span className="text-xs text-red-300">{error}</span>}
    </label>
  );
}
