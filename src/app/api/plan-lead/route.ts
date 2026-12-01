import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { rateLimit, getClientIp, tooMany } from "@/lib/rate-limit";

const isValidEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);

  const rl = await rateLimit("plan-lead", ip, 5, 60 * 60); // 5 / hour / IP
  if (!rl.ok) return tooMany(rl.retryAfter);

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { name, email, answers, hpField } = body;
  if (hpField) return NextResponse.json({ success: true });

  const cleanName = clean(name, 100);
  const cleanEmail = clean(email, 150).toLowerCase();

  if (!cleanName || !cleanEmail) {
    return NextResponse.json({ error: "Name and email are required" }, { status: 400 });
  }
  if (!isValidEmail(cleanEmail)) {
    return NextResponse.json({ error: "Invalid email address" }, { status: 400 });
  }

  const lines = (Array.isArray(answers) ? answers.slice(0, 6) : []).map(
    (a: { step?: unknown; choice?: unknown }) => `- ${clean(a?.step, 30)}: ${clean(a?.choice, 60)}`
  );

  await prisma.contactSubmission.create({
    data: {
      name: cleanName,
      email: cleanEmail,
      message: `[PDF PLAN DOWNLOAD]\n${lines.join("\n")}`,
      ipAddress: ip,
      userAgent: req.headers.get("user-agent")?.slice(0, 300) || null,
    },
  });

  return NextResponse.json({ success: true });
}
