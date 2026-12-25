import { prisma } from "./prisma";
import type { Payment } from "@prisma/client";
import { sendPaymentReceipt } from "./notify";

export async function markPaymentCompleted(orderId: string, captureId: string) {
  return (await completePayment(orderId, captureId)).payment;
}

/** `first` is true only for the caller that actually flipped the payment to COMPLETED (so a receipt is sent once). */
async function completePayment(orderId: string, captureId: string) {
  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({ where: { providerOrderId: orderId } });
    if (!payment) throw new Error("PAYMENT_NOT_FOUND");

    // atomic: only one caller (capture action OR webhook) wins the race
    const updated = await tx.payment.updateMany({
      where: { id: payment.id, status: { not: "COMPLETED" } },
      data: { status: "COMPLETED", providerCaptureId: captureId },
    });
    if (updated.count === 0) return { payment, first: false }; // already processed

    if (payment.installmentId) {
      await tx.paymentInstallment.update({
        where: { id: payment.installmentId },
        data: { status: "PAID", paidAt: new Date() },
      });
    }
    return { payment, first: true };
  });
}

/** Writes an audit entry (once per target+action) and notifies every admin. */
async function flagForReview(
  action: string,
  targetId: string,
  title: string,
  details: Record<string, unknown>
) {
  const duplicate = await prisma.auditLog.findFirst({ where: { action, targetId } });
  if (duplicate) return;

  await prisma.auditLog.create({
    data: {
      actorId: null, // system
      action,
      targetType: "Payment",
      targetId,
      metadata: JSON.parse(JSON.stringify(details)),
    },
  });

  const admins = await prisma.user.findMany({ where: { role: "ADMIN" }, select: { id: true } });
  if (admins.length) {
    await prisma.notification.createMany({
      data: admins.map((a) => ({
        userId: a.id,
        type: "PAYMENT_RECEIVED" as const,
        title,
        body: "Check the audit log and PayPal before taking any action.",
        link: "/admin",
      })),
    });
  }
}

export type SettleResult = "COMPLETED" | "MISMATCH" | "NOT_FOUND";

/**
 * The ONE place that decides whether a PayPal capture counts as "paid".
 * Used by the capture action, the "already captured" recovery path and the webhook,
 * so the amount/currency check can't be skipped by any of them.
 *
 * MISMATCH: money was taken but doesn't match what we billed. We do NOT mark the installment
 * paid and do NOT mark the payment FAILED (that would invite a second charge). The payment stays
 * PENDING, admins are alerted, and a human decides (refund / adjust) in PayPal.
 */
export async function settleCapture(
  orderId: string,
  cap: { id: string; amount?: string; currency?: string }
): Promise<SettleResult> {
  const payment = await prisma.payment.findUnique({ where: { providerOrderId: orderId } });

  if (!payment) {
    await flagForReview("PAYMENT_UNKNOWN_ORDER", orderId, "Payment received for an unknown order", {
      orderId,
      captureId: cap.id,
      amount: cap.amount,
      currency: cap.currency,
    });
    return "NOT_FOUND";
  }

  if (cap.amount !== payment.amount.toFixed(2) || cap.currency !== payment.currency) {
    await flagForReview("PAYMENT_AMOUNT_MISMATCH", payment.id, "Payment amount mismatch: needs review", {
      orderId,
      captureId: cap.id,
      expected: { amount: payment.amount.toFixed(2), currency: payment.currency },
      got: { amount: cap.amount, currency: cap.currency },
    });
    return "MISMATCH";
  }

  const { payment: done, first } = await completePayment(orderId, cap.id);
  if (first) await sendPaymentReceipt(done.id);
  return "COMPLETED";
}

export type RefundResult = "FULL" | "PARTIAL" | "ALREADY" | "NOT_FOUND";

/** Full refund => payment REFUNDED and the installment becomes payable again. Partial => flagged for a human. */
export async function applyRefund(
  captureId: string,
  refund: { amount?: string; currency?: string }
): Promise<{ result: RefundResult; payment: Payment | null }> {
  const payment = await prisma.payment.findUnique({ where: { providerCaptureId: captureId } });
  if (!payment) return { result: "NOT_FOUND", payment: null };
  if (payment.status === "REFUNDED") return { result: "ALREADY", payment };

  const isFull =
    refund.amount === payment.amount.toFixed(2) && refund.currency === payment.currency;

  if (!isFull) {
    await flagForReview("PAYMENT_PARTIAL_REFUND", payment.id, "Partial refund issued: needs review", {
      captureId,
      paid: payment.amount.toFixed(2),
      refunded: refund,
    });
    return { result: "PARTIAL", payment };
  }

  await prisma.$transaction(async (tx) => {
    const updated = await tx.payment.updateMany({
      where: { id: payment.id, status: { not: "REFUNDED" } },
      data: { status: "REFUNDED" },
    });
    if (updated.count === 0) return;
    if (payment.installmentId) {
      await tx.paymentInstallment.update({
        where: { id: payment.installmentId },
        data: { status: "PENDING", paidAt: null },
      });
    }
  });

  await prisma.auditLog.create({
    data: {
      actorId: null,
      action: "PAYMENT_REFUNDED",
      targetType: "Payment",
      targetId: payment.id,
      metadata: { captureId, amount: refund.amount, currency: refund.currency },
    },
  });

  return { result: "FULL", payment };
}
