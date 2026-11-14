"use server";

import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { createPayPalOrder, capturePayPalOrder } from "@/lib/paypal/orders";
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

  const capture = await capturePayPalOrder(orderId);
  const cap = capture.purchaseUnits?.[0]?.payments?.captures?.[0];

  if (capture.status !== "COMPLETED" || !cap?.id) {
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: "FAILED" },
    });
    return { ok: false };
  }

  await markPaymentCompleted(orderId, cap.id);
  return { ok: true };
}