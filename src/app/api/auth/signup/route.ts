import { NextRequest, NextResponse } from "next/server";
import { adminAuth } from "@/lib/firebase-admin";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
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
    const email = decoded.email;
    if (!email) {
      return NextResponse.json({ error: "Email missing on account" }, { status: 400 });
    }

    // Idempotent: if the row already exists, don't touch it or its claims.
    const existing = await prisma.user.findUnique({ where: { firebaseUid: uid } });
    if (existing) {
      return NextResponse.json({ user: { id: existing.id, email: existing.email } });
    }

    // Every public signup is a CLIENT. Admins are created only via the create-admin script.
    await adminAuth.setCustomUserClaims(uid, { role: "CLIENT" });

    const user = await prisma.user.create({
      data: {
        firebaseUid: uid,
        email: email.toLowerCase(),
        name: rawName || null,
        role: "CLIENT",
      },
    });

    // Don't echo the whole DB row back
    return NextResponse.json({ user: { id: user.id, email: user.email } });
  } catch (err) {
    console.error("Signup error:", err);
    return NextResponse.json({ error: "Signup failed" }, { status: 500 });
  }
}
