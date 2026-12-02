"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Calendar, Menu, X } from "lucide-react";
import { useState } from "react";
import AnimatedLogo from "./AnimatedLogo";

export const siteNav = [
  { label: "Services", href: "/services" },
  { label: "How It Works", href: "/how-it-works" },
  { label: "Pricing", href: "/pricing" },
  { label: "About", href: "/about" },
  { label: "FAQs", href: "/faq" },
  { label: "Contact", href: "/contact" },
];

export default function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="fixed left-0 right-0 top-0 z-50 flex h-[78px] items-center justify-between border-b border-black/5 bg-bg/95 px-[6vw]">
      <Link href="/" className="flex items-center" onClick={() => setOpen(false)} aria-label="OZMOpolitan home">
        <AnimatedLogo className="h-[50px] w-auto" />
      </Link>

      <nav
        data-lenis-prevent
        aria-label="Main"
        className={`items-center gap-5 text-sm font-medium text-ink lg:flex xl:gap-8 ${
          open
            ? "absolute left-0 right-0 top-[78px] flex max-h-[calc(100svh-78px)] flex-col items-start gap-5 overflow-y-auto overscroll-contain border-b border-line bg-surface p-6 text-base shadow-lg"
            : "hidden"
        }`}
      >
        {siteNav.map(({ label, href }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              onClick={() => setOpen(false)}
              className={`whitespace-nowrap transition hover:text-accent-deep ${
                active ? "text-accent-deep" : ""
              }`}
            >
              {label}
            </Link>
          );
        })}
        <Link
          href="/contact"
          onClick={() => setOpen(false)}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-bold text-white lg:hidden"
        >
          <Calendar size={14} /> Book a Free Call
        </Link>
      </nav>

      <Link
        href="/contact"
        className="hidden items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-bold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-ink/90 lg:inline-flex"
      >
        <Calendar size={14} /> Book a Free Call
      </Link>

      <button
        className="p-2 text-ink focus:outline-none lg:hidden"
        onClick={() => setOpen(!open)}
        aria-label="Toggle navigation"
        aria-expanded={open}
      >
        {open ? <X size={24} /> : <Menu size={24} />}
      </button>
    </header>
  );
}
