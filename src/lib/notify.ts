import { prisma } from "./prisma";
import { adminNotifyEmail, sendEmail } from "./email";
import { paymentFailedEmail, paymentReceiptEmail, ticketEmail } from "./emailTemplates";

/** Every helper here swallows its own errors: email is a courtesy, never a reason to fail the request. */
async function safe(fn: () => Promise<unknown>) {
  try {
    await fn();
  } catch (err) {
    console.error("[notify] failed", err);
  }
}

export const sendPaymentReceipt = (paymentId: string) =>
  safe(async () => {
    const p = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: { client: true, project: true, installment: { include: { plan: true } } },
    });
    if (!p) return;
    const inst = p.installment;
    const label = !inst
      ? "Payment"
      : inst.plan.numberOfMonths > 1
        ? `Instalment ${inst.installmentNumber} of ${inst.plan.numberOfMonths}`
        : "Full payment";
    const mail = paymentReceiptEmail({
      name: p.client.name,
      project: p.project.name,
      label,
      amount: p.amount.toString(),
      currency: p.currency,
      paidAt: new Date(),
      reference: p.providerCaptureId || p.id,
    });
    await sendEmail({ to: p.client.email, ...mail });
  });

export const sendPaymentFailed = (orderId: string) =>
  safe(async () => {
    const p = await prisma.payment.findUnique({
      where: { providerOrderId: orderId },
      include: { client: true, project: true },
    });
    if (!p) return;
    const mail = paymentFailedEmail({
      name: p.client.name,
      project: p.project.name,
      amount: p.amount.toString(),
      currency: p.currency,
    });
    await sendEmail({ to: p.client.email, ...mail });
  });

export const sendTicketEmail = (args: {
  kind: "created" | "reply";
  ticketId: string;
  subject: string;
  body: string;
  fromName: string;
  /** who the email goes to: the admin inbox, or the client who owns the ticket */
  to: "admin" | { email: string };
}) =>
  safe(async () => {
    const toAdmin = args.to === "admin";
    const to = toAdmin ? adminNotifyEmail() : (args.to as { email: string }).email;
    const mail = ticketEmail({
      kind: args.kind,
      toAdmin,
      subject: args.subject,
      body: args.body,
      from: args.fromName,
      ticketId: args.ticketId,
    });
    await sendEmail({ to, ...mail });
  });
