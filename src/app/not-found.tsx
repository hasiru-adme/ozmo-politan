import type { Metadata } from "next";
import Link from "next/link";
import SiteFooter from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Page not found | Ozmopolitan",
  robots: { index: false },
};

export default function NotFound() {
  return (
    <>
      <main id="main" className="bg-bg px-5 pb-24 pt-[170px] md:px-[6vw] md:pb-32 md:pt-[210px]">
        <h1 className="max-w-[820px] text-[clamp(2.375rem,6vw,5.25rem)] font-normal leading-none tracking-[-0.045em] text-ink">
          That page isn&apos;t here.
        </h1>
        <p className="mt-7 max-w-[560px] text-base leading-[1.7] text-muted md:text-lg">
          The link may be old or mistyped. Head back to the start, or tell us what you were
          looking for and we&apos;ll point you the right way.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            href="/"
            className="bg-ink text-white transition hover:opacity-90 inline-flex min-h-11 rounded-full px-5 gap-2 text-sm font-bold items-center justify-center"
          >
            Back to home
          </Link>
          <Link
            href="/#start"
            className="border border-ink/20 text-ink transition hover:bg-ink/5 inline-flex min-h-11 rounded-full px-5 gap-2 text-sm font-bold items-center justify-center"
          >
            Book a free call
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
