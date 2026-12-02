"use client";

import { useState } from "react";
import { ArrowRight, Clock, Mail, MapPin, Phone } from "lucide-react";
import ContactModal from "./ContactModal";
import { LEGAL } from "@/lib/legalConfig";

const details = [
  { Icon: Phone, label: "Call", text: LEGAL.phone, href: "tel:+61406079247" },
  { Icon: Mail, label: "Email", text: "roshan@adme.group", href: "mailto:roshan@adme.group" },
  {
    Icon: MapPin,
    label: "Visit",
    text: LEGAL.address,
    href: "https://maps.google.com/?q=3/80+Lloyd+Street,+Heidelberg+Heights,+VIC+3081",
  },
  { Icon: Clock, label: "Hours", text: "Mon–Fri, 9am–5pm (Melbourne time). We reply within 1 business day.", href: undefined },
];

export default function ContactPageClient() {
  const [open, setOpen] = useState(false);

  return (
    <section id="start" className="bg-surface px-[6vw] py-16 md:py-24">
      <div className="mx-auto grid max-w-[1200px] gap-12 md:grid-cols-[1.1fr_0.9fr] md:gap-[7vw]">
        <div>
          <h2 className="text-[clamp(28px,3.4vw,46px)] font-normal leading-[1.08] tracking-[-0.03em] text-ink">
            Book a free 20-30 minute call.
          </h2>
          <p className="mt-5 max-w-[520px] text-base leading-[1.7] text-muted">
            Tell us what slows your business down. We will tell you honestly whether we can help, what it
            would cost, and how long it would take. No pressure and no jargon.
          </p>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="mt-8 inline-flex items-center gap-2.5 rounded-full bg-accent px-7 py-4 text-sm font-bold text-ink shadow-[0_10px_25px_rgba(243,181,27,0.25)] transition hover:-translate-y-0.5"
          >
            Send us a message <ArrowRight size={17} />
          </button>
        </div>

        <ul className="space-y-5">
          {details.map(({ Icon, label, text, href }) => (
            <li key={label} className="flex gap-4 rounded-2xl border border-line bg-bg p-5">
              <Icon size={20} className="mt-0.5 shrink-0 text-accent-deep" aria-hidden="true" />
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-muted">{label}</p>
                {href ? (
                  <a href={href} className="mt-1 block text-base text-ink transition hover:text-accent-deep">
                    {text}
                  </a>
                ) : (
                  <p className="mt-1 text-base text-ink">{text}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>

      <ContactModal open={open} onClose={() => setOpen(false)} />
    </section>
  );
}
