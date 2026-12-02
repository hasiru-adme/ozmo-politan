import type { Metadata } from "next";
import SiteHeader from "@/components/SiteHeader";
import PageHero from "@/components/PageHero";
import JourneySection from "@/components/JourneySection";
import NeedsSection from "@/components/NeedsSection";
import FinalCtaSection from "@/components/FinalCtaSection";
import SiteFooter from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Services | OZMO",
  description:
    "Websites, automation, AI, apps and managed support for Australian small businesses. Fixed scope, plain English, one local team.",
  alternates: { canonical: "/services" },
};

export default function ServicesPage() {
  return (
    <>
      <SiteHeader />
      <main className="relative z-10">
        <PageHero eyebrow="Our solutions" title={<>Everything your business needs to run online.</>}>
          Websites, automation, AI, apps and ongoing support from one Melbourne team. Pick one thing or
          build the whole system.
        </PageHero>
        <div id="solutions">
          <JourneySection />
        </div>
        <NeedsSection />
        <div id="start">
          <FinalCtaSection />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
