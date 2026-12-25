import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { rateLimit, getClientIp, tooMany } from "@/lib/rate-limit";
import { adminNotifyEmail, sendEmail } from "@/lib/email";
import { bookingAdminEmail, bookingConfirmEmail } from "@/lib/emailTemplates";
import { allSlots, formatSlot } from "@/lib/booking";

export const dynamic = "force-dynamic";
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export async function GET() {
  const taken = await prisma.booking.findMany({ where: { startsAt: { gte: new Date() } }, select: { startsAt: true } });
  const busy = new Set(taken.map((b) => b.startsAt.getTime()));
  return NextResponse.json({ slots: allSlots().filter((s) => !busy.has(s.getTime())).map((s) => s.toISOString()) });
}

export async function POST(req: NextRequest) {
  const rl = await rateLimit("booking", getClientIp(req), 3, 60 * 60);
  if (!rl.ok) return tooMany(rl.retryAfter);

  const body = await req.json().catch(() => null);
  if (body?.hpField) return NextResponse.json({ success: true });
  const name = str(body?.name), email = str(body?.email).toLowerCase(), phone = str(body?.phone), reason = str(body?.reason);
  const slot = allSlots().find((s) => s.toISOString() === body?.slot);

  if (!name || !phone || !reason || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || name.length > 100 || email.length > 150 || phone.length > 30 || reason.length > 1000) {
    return NextResponse.json({ error: "Please check your details" }, { status: 400 });
  }
  if (!slot) return NextResponse.json({ error: "That time is not available. Please choose another." }, { status: 409 });

  const when = formatSlot(slot);
  try {
    await prisma.$transaction([
      prisma.booking.create({ data: { startsAt: slot, name, email, phone, reason } }),
      // Also listed in /admin/contacts
      prisma.contactSubmission.create({ data: { name, email, phone, message: `Call booked: ${when}\nReason: ${reason}` } }),
    ]);
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") {
      return NextResponse.json({ error: "Someone just booked that time. Please choose another." }, { status: 409 });
    }
    throw err;
  }

  await Promise.all([
    sendEmail({ to: adminNotifyEmail(), replyTo: email, ...bookingAdminEmail({ name, email, phone, reason, when }) }),
    sendEmail({ to: email, ...bookingConfirmEmail(name, when) }),
  ]);
  return NextResponse.json({ success: true, when });
}
