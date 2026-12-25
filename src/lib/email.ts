/**
 * Transactional email through Resend's REST API (no extra dependency).
 *
 * Env:
 *   RESEND_API_KEY      required to actually send. If missing, emails are skipped (and logged) so
 *                       local dev and preview deployments keep working.
 *   EMAIL_FROM          e.g. "Ozmopolitan <hello@mail.ozmopolitan.com.au>". The domain must be verified in Resend.
 *   ADMIN_NOTIFY_EMAIL  where admin alerts go (falls back to ADMIN_EMAIL).
 *
 * sendEmail NEVER throws: a failed email must not break a payment, ticket or contact request.
 */

export type EmailInput = {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
};

export const adminNotifyEmail = () => process.env.ADMIN_NOTIFY_EMAIL || process.env.ADMIN_EMAIL || "";

export async function sendEmail(input: EmailInput): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const to = (Array.isArray(input.to) ? input.to : [input.to]).filter(Boolean);

  if (!to.length) return false;
  if (!key || !from) {
    console.warn(`[email] RESEND_API_KEY / EMAIL_FROM not set, skipped: "${input.subject}"`);
    return false;
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to,
        subject: input.subject,
        html: input.html,
        text: input.text,
        // Replies go to a real inbox (the From address on the mail subdomain has none).
        ...((input.replyTo || adminNotifyEmail()) ? { reply_to: input.replyTo || adminNotifyEmail() } : {}),
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error("[email] Resend rejected the message", res.status, (await res.text()).slice(0, 300));
      return false;
    }
    return true;
  } catch (err) {
    console.error("[email] send failed", err);
    return false;
  }
}
