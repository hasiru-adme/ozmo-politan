import AnimatedLogo from "@/components/AnimatedLogo";
import type { Metadata } from "next";
import Link from "next/link";
import QuoteForm from "./QuoteForm";

export const metadata: Metadata = {
  title: "Request a Free Quote | Ozmopolitan",
  description: "Tell us about your business and what you need. No account required.",
  alternates: { canonical: "/quote" },
};

export default async function QuotePage({ searchParams }: { searchParams: Promise<{ plan?: string; service?: string; from?: string }> }) {
  const { plan, service, from } = await searchParams;

  return (
    <main id="main" className="min-h-screen bg-bg px-[6vw] pt-12 pb-40 text-ink">
      <div className="mx-auto max-w-xl">
        <Link href="/" className="text-sm underline">
          Back to Ozmopolitan
        </Link>
        <Link href="/" aria-label="Ozmopolitan home" className="mt-5 block w-fit"><AnimatedLogo className="h-14 w-auto" /></Link>
        <h1 className="mt-6 text-4xl font-bold">Request a free quote</h1>
        <p className="mt-3 text-muted">No account needed. We reply within 1 business day.</p>
        <QuoteForm initialPlan={plan} service={service} source={from} />
      </div>
    </main>
  );
}