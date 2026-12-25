"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight, Check } from "lucide-react";
import { useState } from "react";
import ServiceSelect from "./ServiceSelect";

const ease = [0.22, 1, 0.36, 1] as const;

const card = {
  hidden: { opacity: 0, y: 30, scale: 0.97 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.8,
      ease,
      delay: 0.3,
      delayChildren: 0.55,
      staggerChildren: 0.08,
    },
  },
};

const item = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease } },
};

const field =
  "w-full rounded-lg border border-white/15 bg-white/[0.07] px-3.5 py-2.5 text-base sm:text-sm text-white " +
  "placeholder:text-white/60 outline-none focus:border-[#f5b800]";

export default function HeroForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [business, setBusiness] = useState("");
  const [phone, setPhone] = useState("");
  const [service, setService] = useState("");
  const [hpField, setHpField] = useState(""); // honeypot
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!service) {
      setErrorMsg("Please select a service");
      setStatus("error");
      return;
    }
    setStatus("loading");
    setErrorMsg("");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone,
          message: `Business: ${business}\nService: ${service}`,
          hpField,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error || "Something went wrong");
        setStatus("error");
        return;
      }

      setStatus("success");
      setName("");
      setEmail("");
      setBusiness("");
      setPhone("");
      setService("");
    } catch {
      setErrorMsg("Network error — please try again");
      setStatus("error");
    }
  }

  return (
    <div className="relative w-full max-w-[520px] lg:ml-auto lg:max-w-[360px] xl:max-w-[420px]">
      <motion.div
        variants={card}
        initial="hidden"
        animate="show"
        className="relative rounded-2xl border border-white/10 bg-black/35 p-5 text-white backdrop-blur-sm"
      >
        <AnimatePresence mode="wait">
          {status !== "success" ? (
            <motion.form
              key="form"
              onSubmit={handleSubmit}
              exit={{ opacity: 0, y: -10, transition: { duration: 0.25 } }}
              className="grid grid-cols-1 gap-3 sm:grid-cols-2"
            >
              {/* Honeypot */}
              <div
                aria-hidden="true"
                style={{ position: "absolute", left: "-9999px", top: "-9999px", height: 0, overflow: "hidden" }}
              >
                <input
                  type="text"
                  name="hp_field_x9"
                  value={hpField}
                  onChange={(e) => setHpField(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                />
              </div>

              <motion.div variants={item} className="sm:col-span-2">
                <h3 className="text-2xl font-bold text-white">Let&apos;s Talk</h3>
                <p className="mt-1 text-sm text-white/70">Tell us about your business.</p>
              </motion.div>

              <label className="flex flex-col gap-1 text-xs font-semibold text-white/80">
                Your name
                <input autoComplete="name" required maxLength={100}
                  value={name} onChange={(e) => setName(e.target.value)} className={field} />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-white/80">
                Business name
                <input autoComplete="organization" required maxLength={100}
                  value={business} onChange={(e) => setBusiness(e.target.value)} className={field} />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-white/80">
                Email address
                <input type="email" autoComplete="email" required maxLength={150}
                  value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-white/80">
                Phone (optional)
                <input type="tel" autoComplete="tel" maxLength={30}
                  value={phone} onChange={(e) => setPhone(e.target.value)} className={field} />
              </label>
              <div className="flex flex-col gap-1 text-xs font-semibold text-white/80 sm:col-span-2">
                <span aria-hidden="true">Service</span>
                <ServiceSelect value={service} onChange={setService} className={field} />
              </div>

              <AnimatePresence>
                {status === "error" && (
                  <motion.p
                    role="alert"
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="text-sm text-red-300 sm:col-span-2"
                  >
                    {errorMsg}
                  </motion.p>
                )}
              </AnimatePresence>

              <button type="submit" disabled={status === "loading"}
                className="sm:col-span-2 inline-flex items-center justify-center bg-[#f5b800] text-black disabled:opacity-70 min-h-[52px] rounded-full px-6 gap-2 text-sm font-bold">
                {status === "loading" ? "Sending..." : "Send Enquiry"}
                <ChevronRight size={16} />
              </button>

              <motion.p variants={item} className="text-center text-xs text-white/60 sm:col-span-2">
                By sending this you agree to our{" "}
                <a href="/privacy" className="underline hover:text-white">
                  Privacy Policy
                </a>
                .
              </motion.p>
            </motion.form>
          ) : (
            <motion.div
              key="done"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease }}
              className="flex min-h-[360px] flex-col items-center justify-center gap-3 text-center"
            >
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.15 }}
                className="flex h-14 w-14 items-center justify-center rounded-full bg-accent text-ink"
              >
                <Check size={26} />
              </motion.span>
              <h3 className="text-xl font-semibold tracking-[-0.02em] text-white">Message sent</h3>
              <p className="max-w-[280px] text-sm leading-relaxed text-white/60">
                Thanks, we&apos;ve received your message. We&apos;ll reply as soon as we can.
              </p>
              <button
                onClick={() => setStatus("idle")}
                className="mt-3 bg-ink text-white transition hover:-translate-y-0.5 inline-flex min-h-[52px] rounded-full px-6 gap-2 text-sm font-bold items-center justify-center"
              >
                Send another
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}