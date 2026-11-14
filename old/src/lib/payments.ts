import { prisma } from "./prisma";

export async function markPaymentCompleted(orderId: string, captureId: string) {
  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { providerOrderId: orderId },
    });
    if (!payment) throw new Error("PAYMENT_NOT_FOUND");

    // atomic: eka parakma complete wenna denne (capture route + webhook race eka handle wenawa)
    const updated = await tx.payment.updateMany({
      where: { id: payment.id, status: { not: "COMPLETED" } },
      data: { status: "COMPLETED", providerCaptureId: captureId },
    });
    if (updated.count === 0) return payment; // already processed

    if (payment.installmentId) {
      await tx.paymentInstallment.update({
        where: { id: payment.installmentId },
        data: { status: "PAID", paidAt: new Date() },
      });
    }

    return payment;
  });
}