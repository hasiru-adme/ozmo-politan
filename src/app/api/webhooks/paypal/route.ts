import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyWebhook } from "@/lib/paypal/webhook";
import { markPaymentCompleted } from "@/lib/payments";

export async function POST(req: NextRequest) {
  const rawBody = await req.text(); // raw body ona, req.json() use karanna epa

  if (!(await verifyWebhook(req.headers, rawBody))) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const event = JSON.parse(rawBody);

  // idempotency
  const existing = await prisma.webhookEvent.findUnique({
    where: { eventId: event.id },
  });
  if (existing?.processed) return NextResponse.json({ ok: true });

  if (!existing) {
    await prisma.webhookEvent.create({
      data: { eventId: event.id, eventType: event.event_type, payload: event },
    });
  }

  try {
    const orderId = event.resource?.supplementary_data?.related_ids?.order_id;

    if (event.event_type === "PAYMENT.CAPTURE.COMPLETED" && orderId) {
      const payment = await prisma.payment.findUnique({ where: { providerOrderId: orderId } });
      const amt = event.resource?.amount;
      if (
        payment &&
        (amt?.value !== payment.amount.toFixed(2) || amt?.currency_code !== payment.currency)
      ) {
        // Don't mark paid on a mismatch: leave unprocessed-flagged for manual review
        console.error("Webhook amount mismatch", { orderId, amt });
        return NextResponse.json({ error: "Amount mismatch" }, { status: 400 });
      }
      await markPaymentCompleted(orderId, event.resource.id);
    }

    if (event.event_type === "PAYMENT.CAPTURE.DENIED" && orderId) {
      await prisma.payment.updateMany({
        where: { providerOrderId: orderId, status: { not: "COMPLETED" } },
        data: { status: "FAILED" },
      });
    }

    if (event.event_type === "PAYMENT.CAPTURE.REFUNDED") {
      const captureId = event.resource?.id;
      // refund eke resource.id eka refund id eka; capture id eka links walin enawa. Hamadama simple wenna meka manual handle karanna.
      console.log("Refund event received", captureId);
    }

    await prisma.webhookEvent.update({
      where: { eventId: event.id },
      data: { processed: true, processedAt: new Date() },
    });
  } catch (err) {
    console.error("Webhook processing failed", err);
    // 500 return karoth PayPal passe retry karanawa
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}