import type { Metadata } from "next";
import SiteHeader from "@/components/SiteHeader";
import PageHero from "@/components/PageHero";
import WhoWeHelpSection from "@/components/WhoWeHelpSection";
import WhySection from "@/components/WhySection";
import FinalCtaSection from "@/components/FinalCtaSection";
import SiteFooter from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "About | OZMO",
  description:
    "A Melbourne team building websites, automation and AI systems for Australian small businesses. Meet the people behind OZMO.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <>
      <SiteHeader />
      <main className="relative z-10">
        <PageHero eyebrow="About OZMO" title={<>A local team you can actually talk to.</>}>
          We are based in Melbourne and work with Australian small businesses that want less admin and
          more customers.
        </PageHero>
        <WhoWeHelpSection />
        <WhySection />
        <div id="start">
          <FinalCtaSection />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
