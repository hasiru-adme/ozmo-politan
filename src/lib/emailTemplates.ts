import { LEGAL } from "./legalConfig";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const site = LEGAL.site.startsWith("http") ? LEGAL.site : "https://www.ozmopolitan.com.au";

export const money = (amount: number | string, currency = "AUD") => {
  const n = Number(amount).toLocaleString("en-AU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return currency === "AUD" ? `A$${n}` : `${currency} ${n}`;
};

export const melbourneDate = (d: Date) =>
  d.toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric", timeZone: "Australia/Melbourne" });

type Layout = { heading: string; paragraphs: string[]; rows?: [string, string][]; cta?: { label: string; href: string } };

function render({ heading, paragraphs, rows, cta }: Layout) {
  const p = paragraphs.map((t) => `<p style="margin:0 0 14px;line-height:1.6;white-space:pre-line">${esc(t)}</p>`).join("");
  const table = rows?.length
    ? `<table style="border-collapse:collapse;margin:6px 0 18px;width:100%">${rows
        .map(
          ([k, v]) =>
            `<tr><td style="padding:8px 0;border-bottom:1px solid #e4e4df;color:#5a5750;width:38%">${esc(k)}</td><td style="padding:8px 0;border-bottom:1px solid #e4e4df;color:#1c1b19">${esc(v)}</td></tr>`
        )
        .join("")}</table>`
    : "";
  const button = cta
    ? `<p style="margin:20px 0"><a href="${esc(cta.href)}" style="background:#f3b51b;color:#1c1b19;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:999px;display:inline-block">${esc(cta.label)}</a></p>`
    : "";
  const html = `<!doctype html><html><body style="margin:0;background:#f7f7f4;font-family:Arial,Helvetica,sans-serif;color:#1c1b19">
<div style="max-width:560px;margin:0 auto;padding:28px 20px">
<p style="font-weight:700;font-size:18px;margin:0 0 20px">Ozmopolitan</p>
<div style="background:#fff;border:1px solid #e4e4df;border-radius:14px;padding:26px">
<h1 style="font-size:20px;margin:0 0 16px">${esc(heading)}</h1>${p}${table}${button}</div>
<p style="font-size:12px;color:#5a5750;margin:16px 4px 0;line-height:1.5">${esc(LEGAL.brand)} · ${esc(LEGAL.address)} · ${esc(LEGAL.phone)}</p>
</div></body></html>`;
  const text = [
    heading,
    "",
    ...paragraphs,
    ...(rows?.length ? ["", ...rows.map(([k, v]) => `${k}: ${v}`)] : []),
    ...(cta ? ["", `${cta.label}: ${cta.href}`] : []),
    "",
    `${LEGAL.brand} · ${LEGAL.address} · ${LEGAL.phone}`,
  ].join("\n");
  return { html, text };
}

export const contactAdminEmail = (c: { name: string; email: string; phone?: string | null; message: string; marketingConsent: boolean }) => ({
  subject: `New enquiry from ${c.name}`,
  ...render({
    heading: "New website enquiry",
    paragraphs: [c.message],
    rows: [
      ["Name", c.name],
      ["Email", c.email],
      ["Phone", c.phone || "-"],
      ["Marketing OK", c.marketingConsent ? "Yes" : "No"],
    ],
    cta: { label: "Open in admin", href: `${site}/admin/contacts` },
  }),
});

export const contactAutoReply = (name: string) => ({
  subject: "We got your message",
  ...render({
    heading: `Thanks ${name.split(" ")[0] || ""}, we got your message`.replace("  ", " "),
    paragraphs: [
      "We will reply within 1 business day (Mon to Fri, Melbourne time).",
      "If it is urgent, call us on " + LEGAL.phone + ".",
    ],
  }),
});

export const paymentReceiptEmail = (p: {
  name?: string | null;
  project: string;
  label: string;
  amount: number | string;
  currency: string;
  paidAt: Date;
  reference: string;
}) => ({
  subject: `Payment received: ${money(p.amount, p.currency)}`,
  ...render({
    heading: "Payment received, thank you",
    paragraphs: [
      `Hi ${p.name?.split(" ")[0] || "there"}, we have received your payment. This email is your payment receipt.`,
    ],
    rows: [
      ["Project", p.project],
      ["Payment", p.label],
      ["Amount", money(p.amount, p.currency)],
      ["Date", melbourneDate(p.paidAt)],
      ["Reference", p.reference],
    ],
    cta: { label: "View your payments", href: `${site}/dashboard/payments` },
  }),
});

export const paymentFailedEmail = (p: { name?: string | null; project: string; amount: number | string; currency: string }) => ({
  subject: "Your payment did not go through",
  ...render({
    heading: "Your payment did not go through",
    paragraphs: [
      `Hi ${p.name?.split(" ")[0] || "there"}, your payment of ${money(p.amount, p.currency)} for ${p.project} was declined, so nothing has been taken.`,
      "You can try again from your dashboard or use a different payment method. If you need help, reply to this email.",
    ],
    cta: { label: "Try again", href: `${site}/dashboard/payments` },
  }),
});

export const ticketEmail = (t: {
  kind: "created" | "reply";
  toAdmin: boolean;
  subject: string;
  body: string;
  from: string;
  ticketId: string;
}) => ({
  subject: t.kind === "created" ? `New ticket: ${t.subject}` : `Reply on: ${t.subject}`,
  ...render({
    heading: t.kind === "created" ? "New support ticket" : "New reply on your ticket",
    paragraphs: [`${t.from} wrote:`, t.body.slice(0, 1500)],
    rows: [["Ticket", t.subject]],
    cta: {
      label: "Open ticket",
      href: `${site}${t.toAdmin ? "/admin/tickets/" : "/dashboard/tickets/"}${t.ticketId}`,
    },
  }),
});

export const verifyEmailMessage = (link: string) => ({
  subject: "Verify your email for Ozmopolitan",
  ...render({
    heading: "Verify your email",
    paragraphs: [
      "Click the button below to finish setting up your account.",
      "If you did not create this account, you can ignore this email.",
    ],
    cta: { label: "Verify my email", href: link },
  }),
});

export const projectRequestAdminEmail = (r: { client: string; email: string; project: string; details: string }) => ({
  subject: `New custom project request: ${r.project}`,
  ...render({
    heading: "New custom project request",
    paragraphs: [r.details],
    rows: [
      ["Client", r.client],
      ["Email", r.email],
      ["Project", r.project],
    ],
    cta: { label: "Open in admin", href: `${site}/admin/projects` },
  }),
});

export const bookingAdminEmail = (b: { name: string; email: string; phone: string; reason: string; when: string }) => ({
  subject: `New call booked: ${b.when}`,
  ...render({
    heading: "New call booking",
    paragraphs: [b.reason],
    rows: [["When", b.when], ["Name", b.name], ["Email", b.email], ["Phone", b.phone]],
  }),
});

export const bookingConfirmEmail = (name: string, when: string) => ({
  subject: "Your call is booked",
  ...render({
    heading: `Thanks ${name.split(" ")[0]}, your call is booked`,
    paragraphs: [`We will phone you on ${when}.`, `To change or cancel, reply to this email or call ${LEGAL.phone}.`],
  }),
});

export const clientInviteEmail = (name: string, link: string) => ({
  subject: "Your Ozmopolitan client area",
  ...render({
    heading: `Welcome, ${name}`,
    paragraphs: [
      "You can see your project’s progress and payments in your client area. Set your password to get started.",
      "The link works for a short time. If it has expired, use “Forgot password” on the login page.",
    ],
    cta: { label: "Set your password", href: link },
  }),
});
