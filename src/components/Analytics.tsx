"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const GA_ID = process.env.NEXT_PUBLIC_GA_ID;
const KEY = "analytics-consent";
// signed-in and account pages are never tracked
const PRIVATE = /^\/(admin|dashboard|login|signup|forgot-password|auth)(\/|$)/;

export default function Analytics() {
  const pathname = usePathname();
  const [consent, setConsent] = useState<string | null>("unknown");

  useEffect(() => {
    try {
      setConsent(localStorage.getItem(KEY));
    } catch {
      setConsent(null);
    }
  }, []);

  const isPrivate = PRIVATE.test(pathname);
  if (GA_ID && typeof window !== "undefined") {
    (window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`] = isPrivate;
  }
  if (!GA_ID || isPrivate) return null;

  const choose = (value: "yes" | "no") => {
    try {
      localStorage.setItem(KEY, value);
    } catch {}
    setConsent(value);
  };

  return (
    <>
      {consent === "yes" && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
          <Script id="ga-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}');`}
          </Script>
        </>
      )}
      {consent === null && (
        <div
          role="region"
          aria-label="Analytics cookies"
          className="fixed inset-x-4 bottom-4 z-[90] mx-auto flex max-w-[560px] flex-col gap-3 rounded-2xl border border-line bg-white p-4 text-sm text-ink shadow-lg sm:flex-row sm:items-center"
        >
          <p className="flex-1">
            May we use analytics cookies to improve this site? <a href="/privacy" className="underline">Privacy Policy</a>
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={() => choose("no")} className="border border-line inline-flex min-h-11 rounded-full px-5 gap-2 text-sm font-bold items-center justify-center">
              Decline
            </button>
            <button type="button" onClick={() => choose("yes")} className="bg-ink text-white inline-flex min-h-11 rounded-full px-5 gap-2 text-sm font-bold items-center justify-center">
              Accept
            </button>
          </div>
        </div>
      )}
    </>
  );
}
