import HeroSection from "@/components/HeroSection";
import ProblemSection from "@/components/ProblemSection";
import QuestionSection from "@/components/QuestionSection";
import JourneySection from "@/components/JourneySection";
import NeedsSection from "@/components/NeedsSection";
import CaseSection from "@/components/CaseSection";
import WhySection from "@/components/WhySection";

import FinalCtaSection from "@/components/FinalCtaSection";
import SiteFooter from "@/components/SiteFooter";
import ScrollVideoBackground from "@/components/ScrollVideoBackground";
import WhoWeHelpSection from "@/components/WhoWeHelpSection";
import PricingSection from "@/components/PricingSection";

export default function Home() {
  return (
    <>
       <ScrollVideoBackground />
      <main id="main" className="relative z-10">

      {/* 1 */}
      <HeroSection />

      {/* 2 */}
      <div id="problems">
        <ProblemSection />
        <QuestionSection />
      </div>

      {/* 3 */}
      <div id="solutions">
        <JourneySection />
        <NeedsSection />
      </div>

      {/* 4 */}
      <div id="action">
        <CaseSection />
      </div>

      {/* 6 */}
      <WhoWeHelpSection />

      {/* 7 */}
      <WhySection />


      {/* 9 */}
      <div id="start">
        <PricingSection />
        <FinalCtaSection />
      </div>

      <SiteFooter />
      </main>
    </>
  );
}