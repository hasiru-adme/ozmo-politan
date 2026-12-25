import path from "node:path";
import type { NextConfig } from "next";
import { buildCsp, CSP_HEADER } from "./src/lib/csp";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

// Routes whose CSP (with a per-request nonce) is set in src/proxy.ts instead.
// Keep this list in sync with the proxy matcher.
const NONCE_ROUTES = "admin|dashboard|login|signup|forgot-password|auth|api";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  poweredByHeader: false,
  turbopack: { root: path.join(__dirname) },
  // One canonical host: send the bare domain to www (matches the canonical tag and sitemap).
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "ozmopolitan.com.au" }],
        destination: "https://www.ozmopolitan.com.au/:path*",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        // Public pages: static CSP (all routes except the ones handled by proxy.ts / API routes)
        source: `/((?!${NONCE_ROUTES}).*)`,
        headers: [{ key: CSP_HEADER, value: buildCsp() }],
      },
    ];
  },
};

export default nextConfig;