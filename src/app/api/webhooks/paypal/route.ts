import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyWebhook } from "@/lib/paypal/webhook";
import { settleCapture, applyRefund } from "@/lib/payments";
import { sendPaymentFailed } from "@/lib/notify";

/* eslint-disable @typescript-eslint/no-explicit-any */

// Store only what we need. The raw event contains payer name/email/address (personal data).
function slimPayload(event: any) {
  const r = event.resource ?? {};
  return {
    id: event.id,
    event_type: event.event_type,
    create_time: event.create_time,
    resource_type: event.resource_type,
    resource: {
      id: r.id,
      status: r.status,
      amount: r.amount,
      supplementary_data: r.supplementary_data,
      links: Array.isArray(r.links) ? r.links.map((l: any) => ({ rel: l.rel, href: l.href })) : undefined,
    },
  };
}

// A refund event's resource is the REFUND; the original capture is behind its "up" link.
function captureIdFromRefund(resource: any): string | null {
  const up = resource?.links?.find((l: any) => l.rel === "up")?.href;
  if (typeof up !== "string") return null;
  const m = up.match(/\/v2\/payments\/captures\/([A-Za-z0-9]+)\/?$/);
  return m ? m[1] : null;
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text(); // must be the RAW body for signature verification

  if (!(await verifyWebhook(req.headers, rawBody))) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  let event: any;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (typeof event?.id !== "string" || typeof event?.event_type !== "string") {
    return NextResponse.json({ error: "Invalid event" }, { status: 400 });
  }

  try {
    // ---- idempotency (safe against two concurrent deliveries of the same event) ----
    let existing = await prisma.webhookEvent.findUnique({ where: { eventId: event.id } });
    if (existing?.processed) return NextResponse.json({ ok: true });

    if (!existing) {
      try {
        await prisma.webhookEvent.create({
          data: { eventId: event.id, eventType: event.event_type, payload: slimPayload(event) },
        });
      } catch (err) {
        if ((err as { code?: string }).code !== "P2002") throw err; // lost the race: row already exists
      }
    }

    const resource = event.resource ?? {};
    const orderId: string | undefined = resource.supplementary_data?.related_ids?.order_id;

    switch (event.event_type) {
      case "PAYMENT.CAPTURE.COMPLETED": {
        if (!orderId) break;
        // settleCapture verifies amount + currency. A mismatch or unknown order is flagged for admins
        // (audit log + notification) and acknowledged with 200, so PayPal doesn't retry it forever.
        await settleCapture(orderId, {
          id: resource.id,
          amount: resource.amount?.value,
          currency: resource.amount?.currency_code,
        });
        break;
      }

      case "PAYMENT.CAPTURE.DENIED":
      case "PAYMENT.CAPTURE.DECLINED": {
        if (!orderId) break;
        const failed = await prisma.payment.updateMany({
          where: { providerOrderId: orderId, status: { notIn: ["COMPLETED", "FAILED"] } },
          data: { status: "FAILED" },
        });
        if (failed.count > 0) await sendPaymentFailed(orderId); // only the first time
        break;
      }

      case "PAYMENT.CAPTURE.REFUNDED": {
        const captureId = captureIdFromRefund(resource);
        if (!captureId) {
          console.error("Refund event without capture link", event.id);
          break;
        }
        const { result } = await applyRefund(captureId, {
          amount: resource.amount?.value,
          currency: resource.amount?.currency_code,
        });
        if (result === "NOT_FOUND") console.error("Refund for unknown capture", captureId);
        break;
      }

      default:
        // Other event types are stored (above) and acknowledged.
        break;
    }

    await prisma.webhookEvent.update({
      where: { eventId: event.id },
      data: { processed: true, processedAt: new Date() },
    });
  } catch (err) {
    console.error("Webhook processing failed", err);
    // 500 => PayPal retries later
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
