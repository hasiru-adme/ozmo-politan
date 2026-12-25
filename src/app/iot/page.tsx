import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import AdmeTechSection from "@/components/AdmeTechSection";

export const metadata: Metadata = {
  alternates: { canonical: "/iot" },
  title: "IoT & Electronics | Ozmopolitan",
  description:
    "Electronics, embedded firmware and connected systems from the ADME.Tech team.",
};

export default function IotPage() {
  return (
    <>
      <header className="fixed left-0 right-0 top-0 z-50 flex h-[72px] items-center justify-between bg-charcoal/80 px-[6vw] backdrop-blur-xl">
        <Link href="/" className="flex items-center" aria-label="Ozmopolitan home">
          <Image src="/ozmopolitan-logo-white.png" alt="Ozmopolitan" width={845} height={384} style={{ height: "44px", width: "auto" }} />
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-white/70 transition hover:text-white"
        >
          <ArrowLeft size={15} /> Back to home
        </Link>
      </header>
      <main id="main" className="pt-[72px]">
        <p className="bg-charcoal px-[6vw] py-3 text-center text-sm text-white/80">
          An additional Ozmopolitan service, delivered by the ADME.Tech team. Looking for a website or automation?{" "}
          <Link href="/#solutions" className="font-bold text-accent underline">
            See our main services
          </Link>
        </p>
        <AdmeTechSection />
      </main>
    </>
  );
}