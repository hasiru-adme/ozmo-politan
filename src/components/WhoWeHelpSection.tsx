"use client";

import { motion, useInView } from "framer-motion";
import { useRef, useState } from "react";
import { ChevronRight } from "lucide-react";

const ease = [0.22, 1, 0.36, 1] as const;

const audiences = [
 
  {
    title: "Construction & Trades",
    text: "Electricians · Plumbers & gas fitters · Carpenters & joiners · Painters & decorators · Tiling, flooring & concreting · Air conditioning / HVAC · Roofing & guttering · Handyman services",
   cta: "See the cleaning workflow",
    href: "#action",
  },
  {
    title: "Food & Hospitality",
    text: "Cafés · Restaurants & bistros · Takeaway shops · Food trucks & coffee vans · Bakeries · Catering · Home-based food businesses · B&Bs / Airbnb management",
  },
  {
    title: "Retail & E-commerce",
    text: "Convenience stores · Specialty grocers · Greengrocers & butchers · Fashion boutiques · Gift & homeware shops · Online stores · Newsagencies",
  },
  {
    title: "Transport & Logistics",
    text: "Rideshare drivers · Taxis & chauffeurs · Couriers · Food delivery · Removalists",
  },
   {
    title: "Cleaning & Property Maintenance",
    text: "House cleaning · Commercial & office cleaning · End of lease cleaning · Carpet & window cleaning · Lawn, gardening & landscaping · Pest control · Pool maintenance",
   
  },
  {
    title: "Health & Care",
    text: "NDIS support providers · Home aged care · Family day care · Physio, chiro & massage · Medical & dental clinics · Counselling & psychology",
  },
  {
    title: "Beauty, Wellness & Fitness",
    text: "Hair, barber & beauty salons · Nail, lash & brow studios · Personal trainers · Gyms, yoga & Pilates",
  },
  {
    title: "Automotive",
    text: "Mechanics · Tyre & battery services · Car wash & detailing · Window tinting & windscreens",
  },
  {
    title: "Professional Services",
    text: "Bookkeepers & tax agents · Mortgage brokers · Real estate & property managers · Law firms & migration agents · Virtual assistants",
  },
  {
    title: "Education & Training",
    text: "Private tutors · Driving schools · Music, dance & art classes · Swim schools",
  },
  {
    title: "Pet Services",
    text: "Mobile dog grooming · Dog walking & pet sitting · Pet training",
  },
];

function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.2, once: false });
  return (
    <motion.div
      ref={ref}
      className={className}
      initial={{ opacity: 0, y: 24 }}
      animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
      transition={{ duration: 0.7, delay: inView ? delay : 0, ease }}
    >
      {children}
    </motion.div>
  );
}

export default function WhoWeHelpSection() {
  const [showAll, setShowAll] = useState(false);

  return (
    <section
      id="who"
      className="bg-sand px-[5vw] py-[90px] md:px-[6vw] md:py-[130px] short:py-14"
    >
      <div className="mx-auto max-w-[1200px]">
        <Reveal>
           <h2 className="max-w-[900px] text-[clamp(34px,5.5vw,72px)]
                      font-medium leading-[1.04] tracking-[-0.055em]">
            Built for Australian
            <span className="block text-accent-text">small businesses.</span>
          </h2>
          <p className="mt-6 max-w-[520px] text-base leading-[1.75] text-muted md:text-lg">
            We start with businesses that live on enquiries, quotes and bookings.
          </p>
        </Reveal>

        <ul className="mt-14 divide-y divide-line border-y border-line">
          {audiences.map((a, i) => (
            <li key={a.title} className={!showAll && i >= 4 ? "hidden" : ""}>
              <Reveal
                delay={0}
                className="grid items-start gap-3 py-5 md:grid-cols-[0.8fr_1.2fr_220px] md:gap-10 short:py-5"
              >
                <h3 className="text-2xl font-medium tracking-[-0.02em] text-ink">
                  {a.title}
                </h3>
                <p className="max-w-[520px] text-base leading-[1.7] text-muted">
                  {a.text}
                </p>
                {a.href ? (
                  <a
                    href={a.href}
                    className="inline-flex items-center gap-2 text-sm font-bold text-ink transition hover:text-accent-text"
                  >
                    {a.cta} <ChevronRight size={15} />
                  </a>
                ) : (
                  <span />
                )}
              </Reveal>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={() => setShowAll(!showAll)}
          aria-expanded={showAll}
          className="mt-8 bg-ink text-white inline-flex min-h-11 rounded-full px-5 gap-2 text-sm font-bold items-center justify-center"
        >
          {showAll ? "Show less" : "Show all industries"}
        </button>
      </div>
    </section>
  );
}