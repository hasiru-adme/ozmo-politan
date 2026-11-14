"use server";

import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { createPayPalOrder, capturePayPalOrder, getPayPalOrder } from "@/lib/paypal/orders";
import { markPaymentCompleted } from "@/lib/payments";

export async function createOrder(installmentId: string): Promise<{ id: string }> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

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

    // PayPal already took the money but our DB missed it => record it, do NOT charge again
    if (st === "COMPLETED") {
      const cap = order?.purchaseUnits?.[0]?.payments?.captures?.[0];
      if (cap?.id) {
        await markPaymentCompleted(pending.providerOrderId, cap.id);
        throw new Error("This payment was already received. Please refresh the page.");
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

export async function captureOrder(orderId: string): Promise<{ ok: boolean }> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  const payment = await prisma.payment.findUnique({
    where: { providerOrderId: orderId },
  });
  if (!payment || payment.clientId !== user.id) throw new Error("Not found");
  if (payment.status === "COMPLETED") return { ok: true };

  // Never capture money for an installment that is already paid
  if (payment.installmentId) {
    const inst = await prisma.paymentInstallment.findUnique({ where: { id: payment.installmentId } });
    if (inst?.status === "PAID") throw new Error("Already paid");
  }

  const capture = await capturePayPalOrder(orderId);
  const cap = capture.purchaseUnits?.[0]?.payments?.captures?.[0];

  if (capture.status !== "COMPLETED" || !cap?.id) {
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: "FAILED" },
    });
    return { ok: false };
  }

  // Verify what PayPal actually captured matches what we billed
  if (
    cap.amount?.value !== payment.amount.toFixed(2) ||
    cap.amount?.currencyCode !== payment.currency
  ) {
    console.error("Capture amount mismatch", { orderId, got: cap.amount });
    await prisma.payment.update({ where: { id: payment.id }, data: { status: "FAILED" } });
    return { ok: false };
  }

  await markPaymentCompleted(orderId, cap.id);
  return { ok: true };
}