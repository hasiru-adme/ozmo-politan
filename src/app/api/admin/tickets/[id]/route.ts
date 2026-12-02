import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { TicketStatus } from "@prisma/client";

const STATUSES = Object.values(TicketStatus) as string[];

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const status = body?.status;

  if (typeof status !== "string" || !STATUSES.includes(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const exists = await prisma.supportTicket.findUnique({ where: { id }, select: { id: true } });
  if (!exists) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const ticket = await prisma.supportTicket.update({ where: { id }, data: { status: status as TicketStatus } });

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "TICKET_STATUS_CHANGED",
      targetType: "SupportTicket",
      targetId: id,
      metadata: { status },
    },
  });

  return NextResponse.json({ ticket });
}
