"use client";


import {
  ChevronRight,
  MapPin,
} from "lucide-react";
import HeroForm from "./HeroForm";
import SiteHeader from "./SiteHeader";

export default function HeroSection() {
  return (
    <>
      <SiteHeader />

      <section
        id="top"
        className="relative flex min-h-[100svh] items-center bg-[#0d0b09] px-[5vw] pb-16 pt-[120px] text-white lg:min-h-[94svh] lg:pb-10 lg:pt-[96px]"
      >
        {/* Background image with a slow zoom. The wrapper clips it, so the form dropdown is not clipped. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            className="absolute inset-0 bg-cover bg-center motion-safe:animate-[hero-zoom_18s_ease-in-out_infinite_alternate]"
            style={{ backgroundImage: "url('/images/hero/desk.jpg')" }}
          />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/85 via-black/45 to-black/25" />
        {/* Right-side shade behind the form (desktop) */}
        <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 bg-gradient-to-l from-black/65 via-black/30 to-transparent lg:block" />

        <div className="relative grid w-full items-center gap-10 lg:grid-cols-[1fr_360px] xl:grid-cols-[1fr_420px]">
          {/* On mobile this fills the first screen, so the form comes after it */}
          <div className="flex min-h-[calc(100svh-160px)] flex-col items-start justify-center lg:block lg:min-h-0">
            <p className="mb-6 inline-flex items-center gap-2 rounded-md border border-[#f5b800]/60 px-3 py-1.5 text-xs font-bold uppercase tracking-wide">
              <img
                src="https://flagcdn.com/w40/au.png"
                srcSet="https://flagcdn.com/w80/au.png 2x"
                width={20}
                height={14}
                alt="Australian flag"
                className="rounded-[2px] object-cover"
              />
              Your digital business partner • Melbourne
            </p>

            <h1 className="text-[clamp(42px,6vw,92px)] lg:text-[clamp(42px,min(6vw,11svh),92px)] font-bold leading-[1.02] tracking-[-0.035em] text-white">
              Less admin.
              {" "}
              <br />
              More time to <span className="text-[#f5b800]">grow.</span>
            </h1>

            <p className="mt-6 max-w-[540px] text-lg leading-8 md:text-xl">
              We connect your website, bookings and business workflows into one smarter system.
            </p>
            <p className="mt-3 max-w-[540px] text-sm text-white/70">
              Practical websites, automation and AI solutions built around how your business works.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <a href="/book" className="inline-flex items-center bg-[#f5b800] text-black min-h-[52px] rounded-full px-6 gap-2 text-sm font-bold justify-center">
                Book a Free Call <ChevronRight size={16} />
              </a>
              <a href="#solutions" className="border border-white/50 text-white inline-flex min-h-[52px] rounded-full px-6 gap-2 text-sm font-bold items-center justify-center">
                Explore Our Solutions
              </a>
            </div>

            <p className="mt-4 text-sm text-white/80">
              Already spoken with Anthony?{" "}
              <a href="/quote?from=meeting" className="font-bold text-[#f5b800] underline">
                Get your written quote
              </a>
            </p>

            <p className="mt-5 flex items-center gap-2 text-xs text-white/70 md:text-sm">
              <MapPin size={15} className="shrink-0 text-[#f5b800]" />
              Melbourne based · Transparent AUD pricing · 3 months support
            </p>
          </div>

          <HeroForm />
        </div>
      </section>
    </>
  );
}