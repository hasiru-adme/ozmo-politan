"use server";

import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { createPayPalOrder, capturePayPalOrder, getPayPalOrder } from "@/lib/paypal/orders";
import { settleCapture } from "@/lib/payments";
import { rateLimit } from "@/lib/rate-limit";

export async function createOrder(installmentId: string): Promise<{ id: string }> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  const rl = await rateLimit("paypal-create", user.id, 20, 10 * 60);
  if (!rl.ok) throw new Error("Too many requests. Please try again shortly.");

  if (typeof installmentId !== "string" || !installmentId) throw new Error("Installment not found");

  const installment = await prisma.paymentInstallment.findUnique({
    where: { id: installmentId },
    include: { plan: { include: { project: true } } },
  });
  if (!installment) throw new Error("Installment not found");
  if (installment.plan.project.clientId !== user.id) throw new Error("Forbidden");
  if (installment.status === "PAID") throw new Error("Already paid");

  // Look at earlier unfinished orders for this installment (newest first).
  // PayPal orders expire after a few hours, so an old PENDING row may point to a dead order:
  // we must CHECK it with PayPal before re-using it, never trust the DB row alone.
  const pendings = await prisma.payment.findMany({
    where: { installmentId: installment.id, clientId: user.id, status: "PENDING" },
    orderBy: { createdAt: "desc" },
  });

  for (const pending of pendings) {
    if (!pending.providerOrderId) continue;
    const order = await getPayPalOrder(pending.providerOrderId);
    const st = order?.status;

    // Still usable => re-use it (avoids two live orders for one installment)
    if (st === "CREATED" || st === "SAVED" || st === "APPROVED" || st === "PAYER_ACTION_REQUIRED") {
      return { id: pending.providerOrderId };
    }

    // PayPal already took the money but our DB missed it => settle it (with the amount check), do NOT charge again
    if (st === "COMPLETED") {
      const cap = order?.purchaseUnits?.[0]?.payments?.captures?.[0];
      // Captured but not final (PayPal review): do not mark it paid and do not charge again.
      if (cap?.id && String(cap.status) === "PENDING") {
        throw new Error("Your earlier payment is still being checked by PayPal. Please do not pay again.");
      }
      if (cap?.id) {
        const r = await settleCapture(pending.providerOrderId, {
          id: cap.id,
          amount: cap.amount?.value,
          currency: cap.amount?.currencyCode,
        });
        throw new Error(
          r === "COMPLETED"
            ? "This payment was already received. Please refresh the page."
            : "A payment for this installment is under review. Please contact support."
        );
      }
    }

    // Expired / voided / unknown => retire the dead row and carry on
    await prisma.payment.update({ where: { id: pending.id }, data: { status: "FAILED" } });
  }

  const orderId = await createPayPalOrder({
    installmentId: installment.id,
    amount: installment.amount.toFixed(2),
    currency: installment.currency,
  });

  await prisma.payment.create({
    data: {
      installmentId: installment.id,
      clientId: user.id,
      projectId: installment.plan.projectId,
      amount: installment.amount,
      currency: installment.currency,
      provider: "paypal",
      providerOrderId: orderId,
      status: "PENDING",
    },
  });

  return { id: orderId };
}

export async function captureOrder(
  orderId: string
): Promise<{ ok: boolean; pending?: boolean; review?: boolean }> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  const rl = await rateLimit("paypal-capture", user.id, 20, 10 * 60);
  if (!rl.ok) throw new Error("Too many requests. Please try again shortly.");

  if (typeof orderId !== "string" || !orderId) throw new Error("Not found");

  const payment = await prisma.payment.findUnique({ where: { providerOrderId: orderId } });
  if (!payment || payment.clientId !== user.id) throw new Error("Not found");
  if (payment.status === "COMPLETED") return { ok: true };

  // Never capture money for an installment that is already paid
  if (payment.installmentId) {
    const inst = await prisma.paymentInstallment.findUnique({ where: { id: payment.installmentId } });
    if (inst?.status === "PAID") throw new Error("Already paid");
  }

  let capture;
  try {
    capture = await capturePayPalOrder(orderId);
  } catch (err) {
    // Declined card, network drop, double click... Check what PayPal really has before deciding.
    console.error("PayPal capture error", { orderId, err });
    const order = await getPayPalOrder(orderId);
    if (order?.status === "COMPLETED") {
      capture = order; // it was captured after all: continue and settle it below
    } else {
      return { ok: false }; // payer can retry on the same order; row stays PENDING
    }
  }

  const cap = capture.purchaseUnits?.[0]?.payments?.captures?.[0];

  // Money is on its way but not final yet (e.g. under PayPal review): the webhook will finish it.
  if (cap?.id && String(cap.status) === "PENDING") {
    return { ok: false, pending: true };
  }

  if (capture.status !== "COMPLETED" || !cap?.id) {
    await prisma.payment.updateMany({
      where: { id: payment.id, status: { not: "COMPLETED" } },
      data: { status: "FAILED" },
    });
    return { ok: false };
  }

  // Amount/currency check lives in settleCapture (shared with the webhook).
  const result = await settleCapture(orderId, {
    id: cap.id,
    amount: cap.amount?.value,
    currency: cap.amount?.currencyCode,
  });

  if (result === "COMPLETED") return { ok: true };
  return { ok: false, review: true };
}
