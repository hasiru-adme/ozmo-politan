import type { Metadata } from "next";
import SiteHeader from "@/components/SiteHeader";
import PageHero from "@/components/PageHero";
import CaseSection from "@/components/CaseSection";
import HowSection from "@/components/HowSection";
import FinalCtaSection from "@/components/FinalCtaSection";
import SiteFooter from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "How It Works | OZMO",
  description:
    "From a free call to launch and 3 months of support. See how OZMO builds a connected system around your small business.",
  alternates: { canonical: "/how-it-works" },
};

export default function HowItWorksPage() {
  return (
    <>
      <SiteHeader />
      <main className="relative z-10">
        <PageHero eyebrow="How it works" title={<>A simple process, from first call to launch.</>}>
          You always know what happens next, what it costs and when it will be done.
        </PageHero>
        <HowSection />
        <div id="action">
          <CaseSection />
        </div>
        <div id="start">
          <FinalCtaSection />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
