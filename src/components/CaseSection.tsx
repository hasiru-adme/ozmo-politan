"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

const caseSteps = [
  { text: "A customer visits your website.", img: "/images/case/website.png" },
  { text: "They request a quote.", img: "/images/case/quote.png" },
  { text: "The request is automatically captured.", img: "/images/case/captured.png" },
  { text: "AI helps qualify the enquiry.", img: "/images/case/ai.png" },
  { text: "Your team gets notified.", img: "/images/case/notified.png" },
  { text: "Customer books a time.", img: "/images/case/booking.png" },
  { text: "Reminder is sent automatically.", img: "/images/case/reminder.png" },
  { text: "Invoice is created.", img: "/images/case/invoice.png" },
  { text: "Payment is received.", img: "/images/case/payment.png" },
  { text: "Customer gets a review request.", img: "/images/case/review.png" },
];
const ease = [0.22, 1, 0.36, 1] as const;

export default function CaseSection() {
  const reduceMotion = useReducedMotion();

  return (
    <section
      id="case"
      className="relative overflow-hidden bg-[#11110f] px-5 py-24 text-white sm:px-8 sm:py-32 lg:px-[7vw] lg:py-36 short:py-14"
    >
      {/* Subtle background lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 right-[-10%]
        h-[450px] w-[450px] rounded-full bg-[#d88900]/[0.07] blur-[140px]"
      />

      <div className="relative mx-auto max-w-[1500px]">

        {/* HEADER */}
        <div className="mb-16 grid gap-8 lg:mb-24 lg:grid-cols-[1.4fr_0.6fr] lg:items-end short:mb-8 short:gap-4">
          <div>
            

            <motion.h2
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ duration: 0.8, ease }}
              className="max-w-[850px] text-[clamp(42px,6.5vw,88px)]
              font-medium leading-[0.99] tracking-[-0.065em] short:text-[clamp(30px,5vw,48px)]"
            >
              Imagine you run
              <br />
              a{" "}
              <span className="relative inline-block text-[#d88900]">
                cleaning business.
                
              </span>
            </motion.h2>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.7, delay: 0.12, ease }}
            className="max-w-[370px] lg:justify-self-end lg:pb-2"
          >
            <p className="text-base leading-7 text-white/55 sm:text-lg">
              From the first enquiry to the final review, every part of
              your business works together. Less manual work. A smoother
              customer experience.
            </p>
          </motion.div>
        </div>

        {/* WORKFLOW */}
        <div className="relative">

          <div className="grid grid-cols-1 gap-x-7 gap-y-10 sm:grid-cols-2
          lg:grid-cols-5 lg:gap-y-16 short:grid-cols-3 short:gap-y-8 short:min-[800px]:grid-cols-5">

            {caseSteps.map((step, index) => (
              <motion.article
                key={step.text}
                initial={
                  reduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: 28 }
                }
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: reduceMotion ? 0.2 : 0.65,
                  delay: reduceMotion ? 0 : (index % 5) * 0.07,
                  ease,
                }}
                className="group relative min-w-0"
              >
                {/* Illustration (image only, no tinted card background) */}
                <div className="relative mb-6 aspect-square w-full overflow-hidden rounded-[5px] short:mb-3">
                  <img
                    src={step.img}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover
                    transition-transform duration-700 ease-out
                    group-hover:scale-105"
                  />
                </div>

                {/* Text — no numbers or number badges */}
                <div className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-[9px] h-1.5 w-1.5 shrink-0
                    rounded-full bg-[#d88900]"
                  />

                  <h3 className="text-[16px] font-medium leading-6 short:text-[14px] short:leading-5
                  tracking-[-0.02em] text-white/90 transition-colors
                  duration-300 group-hover:text-[#d88900]">
                    {step.text}
                  </h3>
                </div>
              </motion.article>
            ))}
          </div>
        </div>

        {/* OUTCOME */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.8, ease }}
          className="mt-24 border-t border-white/10 pt-10
          sm:mt-32 sm:pt-14 short:mt-14 short:pt-8"
        >
          <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <p className="mb-4 text-sm text-white/45">
                That's not just a website.
              </p>

              <h3 className="max-w-[900px] text-[clamp(34px,5.5vw,72px)]
              font-medium leading-[1.04] tracking-[-0.055em] short:text-[clamp(26px,4.5vw,44px)]">
                That's a{" "}
                <span className="text-[#d88900]">
                  digital business system.
                </span>
              </h3>
            </div>

            <a
              href="#contact"
              className="group inline-flex w-fit items-center gap-3
              border-b border-[#d88900]/50 pb-3 text-sm
              font-medium text-white transition-colors
              hover:border-[#d88900] hover:text-[#d88900]"
            >
              Let's make it work for you
              <ArrowUpRight
                size={18}
                className="transition-transform duration-300
                group-hover:-translate-y-1 group-hover:translate-x-1"
              />
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}