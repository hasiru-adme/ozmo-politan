"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Wallet, CalendarDays, CalendarRange, CalendarClock, Check } from "lucide-react";

const PLANS = [
  { id: "1", icon: Wallet, title: "One-time payment", text: "Pay your project cost upfront in one payment." },
  { id: "6", icon: CalendarDays, title: "6-month plan", text: "Spread your project cost over six months." },
  { id: "12", icon: CalendarRange, title: "12-month plan", text: "Enjoy more flexibility with monthly payments." },
  { id: "24", icon: CalendarClock, title: "24-month plan", text: "Spread payments over a longer period." },
];

export default function PricingSection() {
  const [plan, setPlan] = useState<string | null>(null);

  return (
    <section id="payment" className="bg-bg px-[5vw] md:px-[6vw] py-20 text-ink md:py-28">
      <div className="mx-auto max-w-[1200px]">
        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-end lg:gap-16">
          <h2 className="text-4xl leading-[1.08] tracking-[-0.03em] md:text-6xl">
            Built around your business.{" "}
            <span className="font-semibold text-accent-text ">Paid your way.</span>
          </h2>
          <p className="max-w-[460px] leading-[1.7] text-muted">
            Flexible payment options designed around your project and budget.
          </p>
        </div>

        <fieldset className="mt-14">
          <legend className="sr-only">Choose a payment option</legend>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PLANS.map(({ id, icon: Icon, title, text }) => (
              <label key={id} className="group cursor-pointer">
                <input
                  type="radio"
                  name="payment-plan"
                  value={id}
                  checked={plan === id}
                  onChange={() => setPlan(id)}
                  className="peer sr-only"
                />
                <span className="relative flex h-full flex-col rounded-2xl border border-line bg-white p-6 shadow-[0_1px_2px_rgba(28,27,25,0.04)] transition duration-300 group-hover:-translate-y-1 group-hover:border-accent group-hover:shadow-[0_18px_36px_-18px_rgba(28,27,25,0.22)] peer-checked:border-accent peer-checked:ring-1 peer-checked:ring-accent peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent-text motion-reduce:transform-none motion-reduce:transition-none">
                 
                  {plan === id && <Check aria-hidden="true" className="absolute right-5 top-5 h-5 w-5" />}
                  <span className="mt-10 text-lg font-semibold leading-snug">{title}</span>
                  <span className="mt-2 text-sm leading-relaxed text-muted">{text}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="mt-10 text-sm">
          <h3 className="font-semibold">Your quote clearly shows</h3>
          <ul className="mt-3 flex flex-col gap-2 text-muted sm:flex-row sm:flex-wrap sm:gap-x-7">
            {["Total project price", "Deposit, if any", "Instalment amount", "Payment frequency", "Applicable fees"].map((item) => (
              <li key={item} className="flex items-center gap-2">
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8 flex flex-col gap-5 border-t border-line pt-8 md:flex-row md:items-center md:justify-between">
          <p className="max-w-[520px] text-sm leading-relaxed text-muted">
            No fixed packages. Your project price and payment terms are confirmed in your personalised
            quote.
          </p>
          <Link
            href={plan ? `/quote?plan=${plan}` : "/quote"}
            className="shrink-0 bg-ink text-center text-white transition duration-300 hover:bg-accent hover:text-ink motion-reduce:transition-none inline-flex min-h-[52px] rounded-full px-6 gap-2 text-sm font-bold items-center justify-center"
          >
            Request a Free Quote <ChevronRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}