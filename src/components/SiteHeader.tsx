"use client";

import { LEGAL } from "@/lib/legalConfig";
import { Calendar, Menu, Phone, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import AnimatedLogo from "./AnimatedLogo";

const navLinks = [
  { label: "Our Solutions", href: "/#solutions" },
  { label: "See It in Action", href: "/#action" },
  { label: "How It Works", href: "/#how" },
  { label: "Who We Help", href: "/#who" },
  { label: "Why OZMO", href: "/#why" },
  { label: "FAQs", href: "/faq" },
];

export default function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="fixed left-0 right-0 top-0 z-50 flex h-[78px] items-center justify-between border-b border-black/5 bg-bg/95 px-[6vw]">
      <Link
        href="/#top"
        className="flex items-center"
        onClick={() => setMobileOpen(false)}
        aria-label="OZMOpolitan home"
      >
        <AnimatedLogo className="h-[50px] w-auto" />
      </Link>

      <nav
        data-lenis-prevent
        className={`items-center gap-5 text-sm font-medium text-ink lg:flex xl:gap-8 ${
          mobileOpen
            ? "absolute left-0 right-0 top-[78px] flex max-h-[calc(100svh-78px)] flex-col gap-5 overflow-y-auto overscroll-contain border-b border-line bg-surface p-6 text-base shadow-lg short:gap-3 short:p-4"
            : "hidden"
        }`}
      >
        {navLinks.map(({ label, href }) => (
          <a
            key={label}
            href={href}
            className="whitespace-nowrap transition hover:text-accent-deep"
            onClick={() => setMobileOpen(false)}
          >
            {label}
          </a>
        ))}

        <a
          href="/book"
          className="inline-flex items-center justify-center bg-ink text-white lg:hidden min-h-11 rounded-full px-5 gap-2 text-sm font-bold"
          onClick={() => setMobileOpen(false)}
        >
          <Calendar size={14} />
          Book a Free Call
        </a>
      </nav>

      <a
        href="/book"
        className="hidden items-center bg-ink text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-ink/90 lg:inline-flex min-h-11 rounded-full px-5 gap-2 text-sm font-bold justify-center"
      >
        <Calendar size={14} />
        Book a Free Call
      </a>

      <div className="flex items-center gap-1 lg:hidden">
        <a
          href={`tel:${LEGAL.phone.replace(/\s/g, "")}`}
          aria-label={`Call ${LEGAL.phone}`}
          className="flex h-11 w-11 items-center justify-center text-ink"
        >
          <Phone size={22} aria-hidden="true" />
        </a>

        <button
          type="button"
          className="flex h-11 w-11 items-center justify-center text-ink"
        onClick={() => setMobileOpen(!mobileOpen)}
        aria-label="Toggle navigation"
        aria-expanded={mobileOpen}
      >
        {mobileOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>
    </header>
  );
}
