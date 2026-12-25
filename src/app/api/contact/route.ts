import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { rateLimit, getClientIp, tooMany } from "@/lib/rate-limit";
import { adminNotifyEmail, sendEmail } from "@/lib/email";
import { contactAdminEmail, contactAutoReply } from "@/lib/emailTemplates";

const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);

  const rl = await rateLimit("contact", ip, 3, 60 * 60); // 3 / hour / IP
  if (!rl.ok) return tooMany(rl.retryAfter, "Too many submissions. Please try again later.");

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  // Honeypot: real users never fill this hidden field.
  if (body.hpField) return NextResponse.json({ success: true });

  // All fields are type-checked: non-strings become "" instead of throwing.
  const name = str(body.name);
  const email = str(body.email).toLowerCase();
  const phone = str(body.phone);
  const message = str(body.message);
  const marketingConsent = body.marketingConsent === true; // explicit opt-in only

  if (!name || !email || !message) {
    return NextResponse.json({ error: "Name, email and message are required" }, { status: 400 });
  }
  if (name.length > 100 || email.length > 150 || phone.length > 30 || message.length > 2000) {
    return NextResponse.json({ error: "Input too long" }, { status: 400 });
  }
  if (!isValidEmail(email)) {
    return NextResponse.json({ error: "Invalid email address" }, { status: 400 });
  }

  const submission = await prisma.contactSubmission.create({
    data: {
      name,
      email,
      phone: phone || null,
      message,
      marketingConsent,
      marketingConsentAt: marketingConsent ? new Date() : null,
      ipAddress: ip,
      userAgent: req.headers.get("user-agent")?.slice(0, 300) || null,
    },
  });

  // Emails are best effort: the enquiry is already saved even if sending fails.
  await Promise.all([
    sendEmail({
      to: adminNotifyEmail(),
      replyTo: email,
      ...contactAdminEmail({ name, email, phone, message, marketingConsent }),
    }),
    sendEmail({ to: email, ...contactAutoReply(name) }),
  ]);

  return NextResponse.json({ success: true, id: submission.id });
}
