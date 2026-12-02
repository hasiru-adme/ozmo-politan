import type { Metadata } from "next";
import SiteHeader from "@/components/SiteHeader";
import PageHero from "@/components/PageHero";
import FaqSection from "@/components/FaqSection";
import FinalCtaSection from "@/components/FinalCtaSection";
import SiteFooter from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "FAQs | OZMO",
  description:
    "Answers about pricing, timelines, ownership, support and payment plans for OZMO projects.",
  alternates: { canonical: "/faq" },
};

export default function FaqPage() {
  return (
    <>
      <SiteHeader />
      <main className="relative z-10">
        <PageHero eyebrow="FAQs" title={<>Questions we hear a lot.</>}>
          Cost, timing, ownership and support, answered plainly.
        </PageHero>
        <div id="start">
          <FaqSection />
          <FinalCtaSection />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
