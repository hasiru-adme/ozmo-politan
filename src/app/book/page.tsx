import AnimatedLogo from "@/components/AnimatedLogo";
import type { Metadata } from "next";
import Link from "next/link";
import BookingForm from "./BookingForm";
import { LEGAL } from "@/lib/legalConfig";

export const metadata: Metadata = {
  title: "Book a Free Call | Ozmopolitan",
  description: "Choose a free time and we will phone you.",
  alternates: { canonical: "/book" },
};

export default function BookPage() {
  return (
    <main id="main" className="min-h-screen bg-bg px-[6vw] pt-12 pb-24 text-ink">
      <div className="mx-auto max-w-xl">
        <Link href="/" className="text-sm underline">Back to Ozmopolitan</Link>
        <Link href="/" aria-label="Ozmopolitan home" className="mt-5 block w-fit"><AnimatedLogo className="h-14 w-auto" /></Link>
        <h1 className="mt-6 text-4xl font-bold">Book a free call</h1>
        <p className="mt-3 text-muted">
          Choose a time and we will phone you. Or call{" "}
          <a href={`tel:${LEGAL.phone.replace(/\s/g, "")}`} className="underline">{LEGAL.phone}</a>.
        </p>
        <BookingForm />
      </div>
    </main>
  );
}
