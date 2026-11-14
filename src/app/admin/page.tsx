import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import {
  Card,
  EmptyState,
  PageHeader,
  StatCard,
  StatusBadge,
  TableCard,
  formatDate,
  formatMoney,
  td,
  th,
} from "@/components/admin/ui";

export default async function AdminOverviewPage() {
  await requireAdmin();

  const overdueBefore = new Date();
  overdueBefore.setDate(overdueBefore.getDate() - 1); // due more than a day ago

  const [activeProjects, clientCount, openTickets, newContacts, revenue, overdue, projects, tickets, contacts] =
    await Promise.all([
      prisma.project.count({ where: { status: { not: "COMPLETED" } } }),
      prisma.user.count({ where: { role: "CLIENT" } }),
      prisma.supportTicket.count({ where: { status: { in: ["OPEN", "IN_PROGRESS"] } } }),
      prisma.contactSubmission.count({ where: { status: "NEW" } }),
      prisma.payment.aggregate({ where: { status: "COMPLETED" }, _sum: { amount: true } }),
      prisma.paymentInstallment.count({
        where: {
          status: { in: ["PENDING", "OVERDUE"] },
          dueDate: { lt: overdueBefore },
        },
      }),
      prisma.project.findMany({
        include: { client: { select: { name: true, email: true } } },
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
      prisma.supportTicket.findMany({
        where: { status: { in: ["OPEN", "IN_PROGRESS"] } },
        include: { client: { select: { name: true, email: true } } },
        orderBy: { updatedAt: "desc" },
        take: 5,
      }),
      prisma.contactSubmission.findMany({
        where: { status: "NEW" },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
    ]);

  return (
    <div>
      <PageHeader title="Overview" description="What needs your attention right now." />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5">
        <StatCard title="Active projects" value={activeProjects} tone="accent" />
        <StatCard title="Clients" value={clientCount} tone="blue" />
        <StatCard title="Open tickets" value={openTickets} tone={openTickets ? "orange" : "green"} />
        <StatCard title="New enquiries" value={newContacts} tone={newContacts ? "orange" : "green"} />
        <div className="col-span-2 xl:col-span-1">
          <StatCard
            title="Revenue received"
            value={formatMoney(revenue._sum.amount?.toString() ?? 0)}
            hint={overdue ? `${overdue} overdue installment${overdue > 1 ? "s" : ""}` : "No overdue installments"}
            tone={overdue ? "red" : "green"}
          />
        </div>
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-3">
        <section className="xl:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold">Recent projects</h2>
            <Link href="/admin/projects" className="text-sm text-accent-deep hover:underline">
              View all
            </Link>
          </div>

          {projects.length === 0 ? (
            <EmptyState title="No projects yet" hint="Create one from the Projects tab." />
          ) : (
            <TableCard>
              <table className="w-full text-sm">
                <thead className="border-b border-line bg-sand/60">
                  <tr>
                    <th className={th}>Project</th>
                    <th className={th}>Client</th>
                    <th className={th}>Status</th>
                    <th className={`${th} text-right`}>Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {projects.map((p) => (
                    <tr key={p.id} className="transition hover:bg-sand/40">
                      <td className={`${td} font-medium`}>{p.name}</td>
                      <td className={`${td} text-muted`}>{p.client.name || p.client.email}</td>
                      <td className={td}>
                        <StatusBadge status={p.status} />
                      </td>
                      <td className={`${td} text-right tabular-nums`}>{formatMoney(p.totalValue.toString())}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableCard>
          )}
        </section>

        <section className="space-y-6">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold">Open tickets</h2>
              <Link href="/admin/tickets" className="text-sm text-accent-deep hover:underline">
                View all
              </Link>
            </div>
            <Card className="divide-y divide-line">
              {tickets.length === 0 ? (
                <p className="px-4 py-6 text-center text-sm text-muted">All caught up 🎉</p>
              ) : (
                tickets.map((t) => (
                  <Link
                    key={t.id}
                    href={`/admin/tickets/${t.id}`}
                    className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-sand/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{t.subject}</p>
                      <p className="truncate text-xs text-muted">{t.client.name || t.client.email}</p>
                    </div>
                    <StatusBadge status={t.priority} />
                  </Link>
                ))
              )}
            </Card>
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold">New enquiries</h2>
              <Link href="/admin/contacts" className="text-sm text-accent-deep hover:underline">
                View all
              </Link>
            </div>
            <Card className="divide-y divide-line">
              {contacts.length === 0 ? (
                <p className="px-4 py-6 text-center text-sm text-muted">No new enquiries.</p>
              ) : (
                contacts.map((c) => (
                  <Link key={c.id} href="/admin/contacts" className="block px-4 py-3 transition hover:bg-sand/40">
                    <div className="flex items-center justify-between gap-3">
                      <p className="truncate text-sm font-medium">{c.name}</p>
                      <span className="shrink-0 text-xs text-muted">{formatDate(c.createdAt)}</span>
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-xs text-muted">{c.message}</p>
                  </Link>
                ))
              )}
            </Card>
          </div>
        </section>
      </div>
    </div>
  );
}
