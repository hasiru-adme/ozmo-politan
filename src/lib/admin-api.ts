import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import type { NotificationType } from "@prisma/client";

export const forbidden = () => NextResponse.json({ error: "Forbidden" }, { status: 403 });
export const notFound = (what = "Not found") => NextResponse.json({ error: what }, { status: 404 });
export const badRequest = (message: string) => NextResponse.json({ error: message }, { status: 400 });
export const conflict = (message: string) => NextResponse.json({ error: message }, { status: 409 });

/** req.json() that returns null instead of throwing on an empty/invalid body. */
export async function readJson(req: NextRequest): Promise<Record<string, unknown> | null> {
  try {
    const body = await req.json();
    return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Fire-and-forget safe: a failed notification must never fail the admin action itself. */
export async function notifyUser(input: {
  userId: string;
  type: NotificationType;
  title: string;
  body?: string;
  link?: string;
}) {
  try {
    await prisma.notification.create({ data: input });
  } catch (err) {
    console.error("Failed to create notification:", err);
  }
}
