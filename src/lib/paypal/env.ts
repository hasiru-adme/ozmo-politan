// Server-side PayPal environment.
// NEXT_PUBLIC_* values are baked in at BUILD time, so a wrong build env would silently point
// the server at sandbox. PAYPAL_ENV is read at runtime and wins when set.
const raw = process.env.PAYPAL_ENV ?? process.env.NEXT_PUBLIC_PAYPAL_ENVIRONMENT;

export const PAYPAL_IS_PRODUCTION = raw === "production";

export const PAYPAL_API_BASE = PAYPAL_IS_PRODUCTION
  ? "https://api-m.paypal.com"
  : "https://api-m.sandbox.paypal.com";

if (
  process.env.PAYPAL_ENV &&
  process.env.NEXT_PUBLIC_PAYPAL_ENVIRONMENT &&
  process.env.PAYPAL_ENV !== process.env.NEXT_PUBLIC_PAYPAL_ENVIRONMENT
) {
  console.warn(
    "PAYPAL_ENV and NEXT_PUBLIC_PAYPAL_ENVIRONMENT differ: the checkout button and the server will use different PayPal environments."
  );
}
