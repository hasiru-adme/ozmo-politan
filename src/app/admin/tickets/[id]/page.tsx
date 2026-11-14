import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import ReplyBox from "@/app/dashboard/tickets/[id]/ReplyBox";
import StatusSelect from "./StatusSelect";
import { Card, StatusBadge, formatDate } from "@/components/admin/ui";

export default async function AdminTicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;

  const ticket = await prisma.supportTicket.findUnique({
    where: { id },
    include: {
      client: { select: { name: true, email: true } },
      project: { select: { name: true } },
      messages: { orderBy: { createdAt: "asc" }, include: { author: { select: { name: true, email: true } } } },
    },
  });

  if (!ticket) notFound();

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/admin/tickets" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
        <ArrowLeft size={15} /> Back to tickets
      </Link>

      <Card className="mt-3 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-semibold tracking-tight">{ticket.subject}</h1>
            <p className="mt-1 text-sm text-muted">
              {ticket.client.name || ticket.client.email} · {ticket.project.name}
            </p>
            <div className="mt-3 flex items-center gap-2">
              <StatusBadge status={ticket.priority} />
              <span className="text-xs text-muted">Opened {formatDate(ticket.createdAt, true)}</span>
            </div>
          </div>
          <StatusSelect ticketId={ticket.id} currentStatus={ticket.status} />
        </div>
      </Card>

      <div className="mt-5 flex flex-col gap-3">
        {ticket.messages.map((m) => {
          const fromAdmin = m.authorId !== ticket.clientId;
          return (
            <div
              key={m.id}
              className={`max-w-[85%] rounded-2xl p-3.5 text-sm ${
                fromAdmin ? "self-end bg-charcoal text-white" : "self-start border border-line bg-surface"
              }`}
            >
              <p className="whitespace-pre-wrap break-words">{m.body}</p>
              <p className={`mt-1.5 text-xs ${fromAdmin ? "text-white/60" : "text-muted"}`}>
                {m.author.name || m.author.email} · {formatDate(m.createdAt, true)}
              </p>
            </div>
          );
        })}
      </div>

      <ReplyBox ticketId={ticket.id} />
    </div>
  );
}
