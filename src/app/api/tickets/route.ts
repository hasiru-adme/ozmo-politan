import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { rateLimit, tooMany } from "@/lib/rate-limit";
import { sendTicketEmail } from "@/lib/notify";

const PRIORITIES = ["LOW", "MEDIUM", "HIGH"] as const;

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // 10 new tickets / hour / user (each one notifies every admin)
  const rl = await rateLimit("ticket-create", user.id, 10, 60 * 60);
  if (!rl.ok) return tooMany(rl.retryAfter);

  const body = await req.json().catch(() => null);
  const projectId = typeof body?.projectId === "string" ? body.projectId : "";
  const subject = typeof body?.subject === "string" ? body.subject.trim() : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";

  if (!projectId || !subject || !message) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }
  if (subject.length > 200 || message.length > 5000) {
    return NextResponse.json({ error: "Input too long" }, { status: 400 });
  }
  const safePriority = (PRIORITIES as readonly string[]).includes(body?.priority) ? body.priority : "MEDIUM";

  // Make sure the project belongs to this client
  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project || project.clientId !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const ticket = await prisma.supportTicket.create({
    data: {
      projectId,
      clientId: user.id,
      subject,
      priority: safePriority,
      messages: { create: { authorId: user.id, body: message } },
    },
    include: { messages: true },
  });

  const admins = await prisma.user.findMany({ where: { role: "ADMIN" } });
  await prisma.notification.createMany({
    data: admins.map((a) => ({
      userId: a.id,
      type: "TICKET_CREATED" as const,
      title: `New ticket: ${subject}`,
      body: message.slice(0, 100),
      link: `/admin/tickets/${ticket.id}`,
    })),
  });

  await sendTicketEmail({
    kind: "created",
    ticketId: ticket.id,
    subject,
    body: message,
    fromName: user.name || user.email,
    to: "admin",
  });

  return NextResponse.json({ ticket });
}
