import type { Metadata } from "next";
import SiteHeader from "@/components/SiteHeader";
import PageHero from "@/components/PageHero";
import PackagesWithCheckout from "@/components/PackagesWithCheckout";
import FinalCtaSection from "@/components/FinalCtaSection";
import SiteFooter from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Pricing & Packages | OZMO",
  description:
    "Clear packages from A$2,500 (AUD, GST exclusive) with instalment plans and 3 months of support. Final quote confirmed in writing before work starts.",
  alternates: { canonical: "/pricing" },
};

export default function PricingPage() {
  return (
    <>
      <SiteHeader />
      <main className="relative z-10">
        <PageHero eyebrow="Pricing" title={<>Clear prices. No surprise fees.</>}>
          Packages in Australian dollars, with instalment plans to protect your cash flow. We confirm
          your final quote in writing before any work starts.
        </PageHero>
        <div id="start">
          <PackagesWithCheckout />
          <FinalCtaSection />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
