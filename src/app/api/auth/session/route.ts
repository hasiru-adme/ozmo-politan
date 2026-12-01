import { NextRequest, NextResponse } from "next/server";
import { adminAuth } from "@/lib/firebase-admin";
import { rateLimit, getClientIp, tooMany } from "@/lib/rate-limit";

const SESSION_EXPIRES_IN = 60 * 60 * 24 * 5 * 1000; // 5 days, in ms

export async function POST(req: NextRequest) {
  // 10 login attempts / 10 min / IP
  const rl = await rateLimit("session", getClientIp(req), 10, 10 * 60);
  if (!rl.ok) return tooMany(rl.retryAfter);

  const body = await req.json().catch(() => null);
  const idToken = typeof body?.idToken === "string" ? body.idToken : null;

  if (!idToken) {
    return NextResponse.json({ error: "Missing token" }, { status: 400 });
  }

  try {
    // createSessionCookie only accepts an ID token from a recent sign-in (~5 min),
    // so a long-lived cookie can't be minted from an old stolen token.
    const decoded = await adminAuth.verifyIdToken(idToken);

    // Don't create a session until the email is verified
    if (!decoded.email_verified) {
      return NextResponse.json({ error: "Email not verified" }, { status: 403 });
    }

    const sessionCookie = await adminAuth.createSessionCookie(idToken, {
      expiresIn: SESSION_EXPIRES_IN,
    });

    const response = NextResponse.json({ success: true });
    response.cookies.set("session", sessionCookie, {
      maxAge: SESSION_EXPIRES_IN / 1000,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    return response;
  } catch (err) {
    console.error("Session creation error:", err);
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }
}
