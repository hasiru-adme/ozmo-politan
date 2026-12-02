import type { Metadata } from "next";
import SiteHeader from "@/components/SiteHeader";
import PageHero from "@/components/PageHero";
import ContactPageClient from "@/components/ContactPageClient";
import SiteFooter from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Contact | OZMO",
  description:
    "Book a free call with OZMO. Melbourne-based, replies within 1 business day.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <>
      <SiteHeader />
      <main className="relative z-10">
        <PageHero eyebrow="Contact" title={<>Let&apos;s talk about your business.</>}>
          Free call, honest advice and a written quote before any work starts.
        </PageHero>
        <ContactPageClient />
      </main>
      <SiteFooter />
    </>
  );
}
