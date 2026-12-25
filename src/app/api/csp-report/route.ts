import { NextRequest, NextResponse } from "next/server";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

// Receives CSP violation reports from browsers (public endpoint, so: rate-limited, size-capped, log-only).
export async function POST(req: NextRequest) {
  const rl = await rateLimit("csp-report", getClientIp(req), 30, 60);
  if (rl.ok) {
    const text = (await req.text().catch(() => "")).slice(0, 4000);
    // JSON.stringify so a report can't inject fake log lines
    console.warn("[CSP violation]", JSON.stringify(text));
  }
  return new NextResponse(null, { status: 204 });
}
