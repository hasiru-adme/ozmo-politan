import { NextRequest, NextResponse } from "next/server";
import { adminAuth } from "@/lib/firebase-admin";
import { sendEmail } from "@/lib/email";
import { verifyEmailMessage } from "@/lib/emailTemplates";
import { rateLimit, getClientIp, tooMany } from "@/lib/rate-limit";

// Fixed on the server. Never build this from the request (Host / Origin headers).
const APP_URL = process.env.APP_URL || "https://ozmopolitan.com.au";

export async function POST(req: NextRequest) {
  const ipLimit = await rateLimit("verify-ip", getClientIp(req), 20, 60 * 60);
  if (!ipLimit.ok) return tooMany(ipLimit.retryAfter);

  const body = await req.json().catch(() => null);
  const idToken = typeof body?.idToken === "string" ? body.idToken : null;
  if (!idToken) return NextResponse.json({ error: "Missing token" }, { status: 400 });

  // The email comes from the verified token only, never from the request body.
  const decoded = await adminAuth.verifyIdToken(idToken).catch(() => null);
  if (!decoded?.email) return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  if (decoded.email_verified) return NextResponse.json({ ok: true });

  const userLimit = await rateLimit("verify-user", decoded.uid, 3, 10 * 60);
  if (!userLimit.ok) return tooMany(userLimit.retryAfter);

  try {
    const firebaseLink = await adminAuth.generateEmailVerificationLink(decoded.email);
    const oobCode = new URL(firebaseLink).searchParams.get("oobCode");
    if (!oobCode) throw new Error("No oobCode in generated link");

    const link = new URL("/auth/action", APP_URL);
    link.searchParams.set("mode", "verifyEmail");
    link.searchParams.set("oobCode", oobCode);

    const sent = await sendEmail({ to: decoded.email, ...verifyEmailMessage(link.toString()) });
    if (!sent) return NextResponse.json({ error: "Email not sent" }, { status: 502 });

    return NextResponse.json({ ok: true });
  } catch (err) {
    // Do not log the link or code.
    console.error("Verification email failed:", (err as { code?: string }).code ?? "unknown");
    return NextResponse.json({ error: "Email not sent" }, { status: 500 });
  }
}
