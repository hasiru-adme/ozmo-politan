"use client";

import { CTA } from "@/lib/cta";
import { AnimatePresence, motion } from "framer-motion";
import { Plus } from "lucide-react";
import { useState } from "react";

const ease = [0.22, 1, 0.36, 1] as const;

const faqs = [
  {
    q: "How much does it cost?",
    a: "It depends on what your business needs. We prepare a tailored quote based on your goals, requirements and budget. All project costs are confirmed in writing before work begins. Any third-party or ongoing costs are explained upfront.",
  },
  {
    q: "Are there any ongoing monthly costs?",
    a: "It depends on your setup. Third-party costs such as hosting, domain registration, software licences and usage-based fees may apply. Ongoing support is available if you need it. We list the expected costs in your quote.",
  },
  {
    q: "How long does a project take?",
    a: "Timelines depend on the scope and complexity of your project. Once we understand your requirements, we'll provide a clear timeline with key milestones before getting started.",
  },
  {
    q: "Do I own my website and systems?",
    a: "Yes. Ownership and access arrangements are clearly outlined in your project agreement. We aim to give you control over your website, content and digital assets.",
  },
  {
    q: "What happens after launch?",
    a: "We provide three months of post-launch support to help you settle in. After that, ongoing support and maintenance options can be arranged if needed.",
  },
  {
    q: "Do I need to understand the technology?",
    a: "Not at all. We handle the technical side and explain everything in straightforward language. You can focus on running your business while we take care of the digital setup.",
  },
  {
    q: "Can you connect the tools I already use?",
    a: "In many cases, yes. We can explore integrations with your existing business tools, depending on their capabilities and available integrations.",
  },
  {
    q: "Can I start with a small project and expand later?",
    a: "Yes. You can start with what matters most, such as a website or a single workflow, and add more as your business grows. Each new stage is quoted before work begins.",
  },
  {
    q: "Is there a lock-in contract?",
    a: "Project terms are agreed upfront. Any ongoing services, subscriptions or support arrangements will be explained clearly before you commit.",
  },
];

export default function FaqSection() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section
      id="faq"
      className="bg-[#F7F6F2] px-[5vw] py-[90px] md:px-[6vw] md:py-[130px]"
    >
      <div className="mx-auto grid max-w-[1200px] gap-12 md:grid-cols-[0.8fr_1.2fr] md:gap-[7vw]">
        <div>
           <h1 className="max-w-[900px] text-[clamp(34px,5.5vw,72px)]
                      font-medium leading-[1.04] tracking-[-0.055em]">
            Questions we
            <span className="block text-accent-deep">hear a lot.</span>
          </h1>
          <p className="mt-6 max-w-[360px] text-base leading-[1.7] text-muted md:text-lg">
            Cost, timing, ownership and support. Can&apos;t find your answer?
            Ask us on a free call.
          </p>
          <a
            href={CTA.href}
            className="mt-8 inline-flex items-center bg-accent text-ink shadow-[0_10px_25px_rgba(243,181,27,0.25)] transition hover:-translate-y-0.5 min-h-[52px] rounded-full px-6 gap-2 text-sm font-bold justify-center"
          >
            {CTA.label}
          </a>
        </div>

        <div className="divide-y divide-line border-y border-line">
          {faqs.map((item, i) => {
            const isOpen = open === i;
            return (
              <div key={item.q}>
                <h3>
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? null : i)}
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${i}`}
                    id={`faq-btn-${i}`}
                    className="flex w-full items-center justify-between gap-6 py-6 text-left"
                  >
                    <span className="text-lg font-medium tracking-[-0.01em] text-ink md:text-xl">
                      {item.q}
                    </span>
                    <motion.span
                      animate={{ rotate: isOpen ? 45 : 0 }}
                      transition={{ duration: 0.3, ease }}
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink"
                    >
                      <Plus size={16} />
                    </motion.span>
                  </button>
                </h3>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={`faq-panel-${i}`}
                      role="region"
                      aria-labelledby={`faq-btn-${i}`}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.35, ease }}
                      className="overflow-hidden"
                    >
                      <p className="max-w-[640px] pb-6 text-base leading-[1.7] text-muted">
                        {item.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}