import { NextRequest, NextResponse } from "next/server";
import { adminAuth } from "@/lib/firebase-admin";
import { prisma } from "@/lib/prisma";
import { rateLimit, getClientIp, tooMany } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  // 10 signups / hour / IP
  const rl = await rateLimit("signup", getClientIp(req), 10, 60 * 60);
  if (!rl.ok) return tooMany(rl.retryAfter);

  const body = await req.json().catch(() => null);
  const idToken = typeof body?.idToken === "string" ? body.idToken : null;
  const rawName = typeof body?.name === "string" ? body.name.trim().slice(0, 100) : "";

  if (!idToken) {
    return NextResponse.json({ error: "Missing token" }, { status: 400 });
  }

  try {
    // uid & email come from the VERIFIED token, never from the request body.
    const decoded = await adminAuth.verifyIdToken(idToken);
    const uid = decoded.uid;
    const email = decoded.email?.toLowerCase();
    if (!email) {
      return NextResponse.json({ error: "Email missing on account" }, { status: 400 });
    }

    // 1) Same Firebase account again => idempotent, don't touch the row or its claims.
    const byUid = await prisma.user.findUnique({ where: { firebaseUid: uid } });
    if (byUid) {
      return NextResponse.json({ user: { id: byUid.id, email: byUid.email } });
    }

    // 2) Same EMAIL but a different Firebase account (e.g. Google + email/password).
    //    NEVER auto-link: if the other sign-in method hadn't verified the email, that would let
    //    someone take over an existing client's projects and payments.
    const byEmail = await prisma.user.findUnique({ where: { email } });
    if (byEmail) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in with your original method." },
        { status: 409 }
      );
    }

    // Every public signup is a CLIENT. Admins are created only via the create-admin script.
    let user;
    try {
      user = await prisma.user.create({
        data: { firebaseUid: uid, email, name: rawName || null, role: "CLIENT" },
      });
    } catch (err) {
      // Two requests at once (double click / retry): the unique constraint caught the second one
      if ((err as { code?: string }).code === "P2002") {
        const again = await prisma.user.findUnique({ where: { firebaseUid: uid } });
        if (again) return NextResponse.json({ user: { id: again.id, email: again.email } });
        return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
      }
      throw err;
    }

    await adminAuth.setCustomUserClaims(uid, { role: "CLIENT" });

    return NextResponse.json({ user: { id: user.id, email: user.email } });
  } catch (err) {
    console.error("Signup error:", err);
    return NextResponse.json({ error: "Signup failed" }, { status: 500 });
  }
}
