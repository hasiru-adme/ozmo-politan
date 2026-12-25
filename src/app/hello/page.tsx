import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import AnimatedLogo from "@/components/AnimatedLogo";
import { LEGAL } from "@/lib/legalConfig";

export const metadata: Metadata = {
  title: "Good to meet you | Ozmopolitan",
  robots: { index: false }, // a page for people who were sent the link
};

// File in /public
const PHOTO = "/anthony.jpg";

const STEPS = [
  "Tell me what to fix first.",
  "I send a written quote with the price, scope and dates.",
  "You decide. Nothing starts until you say yes.",
];

export default async function HelloPage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  // QR codes at events can use /hello?from=event
  const { from } = await searchParams;
  const source = from === "event" ? "event" : "meeting";

  return (
    <main id="main" className="min-h-screen bg-bg px-[6vw] py-10 text-ink">
      <div className="mx-auto max-w-md">
        <AnimatedLogo className="h-14 w-auto" />
        {PHOTO && <Image src={PHOTO} alt="Anthony Roshan Udugama" width={128} height={128} className="mt-8 h-32 w-32 rounded-full object-cover" />}
        <h1 className="mt-8 text-4xl font-bold">Good to meet you.</h1>
        <p className="mt-4 text-lg">I’m Anthony Roshan Udugama, founder of Ozmopolitan. Here is what happens next.</p>
        <ol className="mt-4 list-decimal space-y-2 pl-5">
          {STEPS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <Link href={`/quote?from=${source}`} className="mt-8 flex min-h-[52px] items-center justify-center rounded-full bg-accent px-6 text-sm font-bold">
          Get my written quote
        </Link>
        <p className="mt-5 text-center">
          Prefer to talk?{" "}
          <a href={`tel:${LEGAL.phone.replace(/\s/g, "")}`} className="font-bold underline">
            Call me
          </a>
        </p>
        <p className="mt-10 text-center text-sm">
          <Link href="/" className="underline">
            See the full website
          </Link>
        </p>
      </div>
    </main>
  );
}
