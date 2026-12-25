"use client";

import Image from "next/image";
import { useState } from "react";
import HowModal from "./HowModal";
import { ChevronRight, BarChart3, Check, Clock, Cpu, Laptop } from "lucide-react";

const needs = [
  { title: "Get online", Icon: Laptop, text: "Your business deserves a professional online presence.", items: ["Business Websites", "Landing Pages", "E-commerce"], cta: "Get a website quote", service: "website" },
  { title: "Save time", Icon: Clock, text: "Automate repetitive tasks and focus on what matters.", items: ["Workflow Automation", "Booking Systems", "CRM Integration"], cta: "Get an automation quote", service: "automation" },
  { title: "Use AI", Icon: Cpu, text: "Work smarter with AI-powered tools.", items: ["AI Assistants", "Smart Responses", "Business Insights"], cta: "Get an AI quote", service: "ai" },
  { title: "Grow", Icon: BarChart3, text: "Get more customers and grow your business.", items: ["Digital Marketing", "SEO Services", "Analytics & Insights"], cta: "Get a growth quote", service: "growth" },
];

export default function NeedsSection() {
  const [active, setActive] = useState(0);

  return (
    <section id="needs" className="relative overflow-hidden bg-[#f7f5f0] px-[5vw] md:px-[6vw] py-20 md:py-28">
      <Image
        src="/images/hero/hero-visual-1.jpeg"
        alt=""
        fill
        sizes="100vw"
        className="object-cover object-[center_65%]"
      />
      {/* Keeps the text readable over the photo */}
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#f7f5f0] via-[#f7f5f0]/85 to-[#f7f5f0]/55" />

      <div className="relative mx-auto max-w-[1200px]">
        
         <h3 className="max-w-[900px] text-[clamp(34px,5.5vw,72px)]
                      font-medium leading-[1.04] tracking-[-0.055em]">
          What does your business
          <br />
          <span className="text-[#d88900]">need right now?</span>
        </h3>
        <p className="mt-5 max-w-[560px] text-base leading-7 text-neutral-500 md:text-lg">
          You don’t need to understand the technology. Just tell us what is making your business harder. We’ll help you find the right solution.
        </p>

        <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {needs.map(({ title, Icon, text, items, cta, service }, i) => {
            const on = active === i;
            return (
              <article
                key={title}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                className={`relative flex flex-col overflow-hidden rounded-3xl border p-6 transition-all duration-300 ${
                  on
                    ? "border-[#1c1b19] bg-[#1c1b19] text-white"
                    : "border-neutral-200 bg-white text-neutral-900"
                }`}
              >
                <div className="relative flex flex-1 flex-col">
                  <h3 className="mt-3 text-2xl font-bold">{title}</h3>
                  <p className={`mt-4 min-h-[3.5rem] max-w-[220px] text-[15px] leading-7 ${on ? "text-white/80" : "text-neutral-700"}`}>{text}</p>
                  <ul className={`mb-6 mt-4 space-y-2 text-sm ${on ? "text-white/85" : "text-neutral-500"}`}>
                    {items.map((item) => (
                      <li key={item} className="flex items-center gap-2">
                      
                        {item}
                      </li>
                    ))}
                  </ul>
                  <a
                    href={`/quote?service=${service}`}
                    className={`mt-auto inline-flex items-center justify-center gap-2 min-h-11 rounded-full border px-5 text-sm font-bold ${
                      on ? "w-fit border-[#f5b800] bg-[#f5b800] text-neutral-900" : "border-neutral-200"
                    }`}
                  >
                    {cta}  
                  </a>
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-8 flex justify-center gap-2">
          {needs.map(({ title }, i) => (
            <button
              key={title}
              type="button"
              aria-label={`Highlight ${title}`}
              onClick={() => setActive(i)}
              className={`h-1.5 w-8 rounded-full ${active === i ? "bg-[#f5b800]" : "bg-neutral-300"}`}
            />
          ))}
        </div>

        <HowModal />

        <p className="mt-10 text-center text-sm text-neutral-700">
          Also available: electronics and connected devices.{" "}
          <a href="/iot" className="font-bold underline">
            See IoT &amp; Electronics
          </a>
        </p>
      </div>
    </section>
  );
}