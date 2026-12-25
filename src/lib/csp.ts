/**
 * Content-Security-Policy builder.
 *
 * Two modes, same allow-list of third parties:
 *  - STATIC  (public marketing pages, set in next.config.ts): script-src allows 'unsafe-inline',
 *    because Next.js needs inline bootstrap scripts and a per-request nonce would force every
 *    public page to be rendered dynamically (no CDN caching).
 *  - NONCE   (login, signup, forgot-password, auth, /dashboard, /admin; set in proxy.ts):
 *    script-src uses a per-request nonce + 'strict-dynamic', so injected inline scripts do NOT run.
 *    These are the pages where an XSS would hurt most, and they are already dynamic.
 *
 * Starts in REPORT-ONLY mode (nothing is blocked, violations are POSTed to /api/csp-report).
 * Set CSP_ENFORCE=true (at build AND runtime) to switch to enforcing.
 */

const isDev = process.env.NODE_ENV !== "production";

export const CSP_HEADER =
  process.env.CSP_ENFORCE === "true" ? "Content-Security-Policy" : "Content-Security-Policy-Report-Only";

const PAYPAL = "https://*.paypal.com https://*.paypalobjects.com";
const FIREBASE_API = "https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.googleapis.com";

export function buildCsp(opts: { nonce?: string } = {}): string {
  const script = opts.nonce
    ? [`'self'`, `'nonce-${opts.nonce}'`, `'strict-dynamic'`, PAYPAL, "https://apis.google.com"] // hosts = fallback for old browsers
    : [`'self'`, `'unsafe-inline'`, PAYPAL, "https://apis.google.com"];
  script.push("https://*.googletagmanager.com"); // Google Analytics
  if (isDev) script.push(`'unsafe-eval'`); // React dev tooling only

  const connect = [`'self'`, PAYPAL, FIREBASE_API, "https://*.google-analytics.com", "https://*.analytics.google.com", "https://*.googletagmanager.com"];
  if (isDev) connect.push("ws://localhost:*", "ws://127.0.0.1:*");

  const directives: Record<string, string[]> = {
    "default-src": [`'self'`],
    "script-src": script,
    // inline styles are needed by framer-motion / GSAP / Next; fonts are self-hosted via next/font
    "style-src": [`'self'`, `'unsafe-inline'`, "https://*.paypal.com"],
    "font-src": [`'self'`, "data:"],
    "img-src": [`'self'`, "data:", "blob:", PAYPAL, "https://flagcdn.com", "https://*.google-analytics.com", "https://*.googletagmanager.com"], // flagcdn = hero flag
    "media-src": [`'self'`, "blob:"],
    "connect-src": connect,
    // PayPal buttons render in iframes; firebaseapp.com = Firebase Auth helper iframe
    "frame-src": ["https://*.paypal.com", "https://*.firebaseapp.com"],
    "object-src": [`'none'`],
    "base-uri": [`'self'`],
    "form-action": [`'self'`, "https://*.paypal.com"],
    "frame-ancestors": [`'none'`],
    "report-uri": ["/api/csp-report"],
  };

  return Object.entries(directives)
    .map(([k, v]) => `${k} ${v.join(" ")}`)
    .join("; ");
}