import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/Toast";
import SmoothScroll from "@/components/SmoothScroll";
import SiteLoader from "@/components/SiteLoader";
import Analytics from "@/components/Analytics";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.ozmopolitan.com.au"), // real domain eka
  title: "Web Design & Automation Melbourne | Ozmopolitan",
  description:
    "Melbourne-based team building websites, automation and AI systems for Australian small businesses. 3 months free support and interest-free payment plans.",
  alternates: { canonical: "/" },
  // Search Console "HTML tag" method: set GOOGLE_SITE_VERIFICATION in the host env
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
  openGraph: {
    type: "website",
    locale: "en_AU",
    siteName: "Ozmopolitan",
    url: "/",
    title: "Ozmopolitan | Digital Solutions for Australian Businesses",
    description: "Websites, automation, AI and managed support from one team.",
    images: ["/og.jpg"], // 1200x630 image ekak hadanna
  },
    icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon-96x96.png", sizes: "96x96", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
  manifest: "/site.webmanifest",
};

const figtree = Figtree({
  subsets: ["latin"],
  variable: "--font-figtree",
  display: "swap",
});

const schema = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  name: "Ozmopolitan",
  url: "https://www.ozmopolitan.com.au",
  logo: "https://www.ozmopolitan.com.au/ozmopolitan-logo.png",
  image: "https://www.ozmopolitan.com.au/og.jpg",
  telephone: "+61406079247",
  email: "roshan@adme.group",
  address: {
    "@type": "PostalAddress",
    streetAddress: "3/80 Lloyd Street",
    addressLocality: "Heidelberg Heights",
    addressRegion: "VIC",
    postalCode: "3081",
    addressCountry: "AU",
  },
  areaServed: { "@type": "Country", name: "Australia" },
  serviceType: ["Web design", "Business automation", "AI solutions", "Managed hosting"],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-AU" className={figtree.variable} suppressHydrationWarning>
      <body suppressHydrationWarning>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:text-sm focus:font-bold focus:text-white"
        >
          Skip to content
        </a>
        <SiteLoader />
        <Analytics />
        <SmoothScroll />
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}