import type { Metadata } from "next";
import FaqSection from "@/components/FaqSection";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "FAQs | Ozmopolitan",
  description: "Answers about cost, timing, ownership and support for your website or automation project.",
  alternates: { canonical: "/faq" },
};

export default function FaqPage() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="pt-[78px]">
        <FaqSection />
      </main>
      <SiteFooter />
    </>
  );
}
