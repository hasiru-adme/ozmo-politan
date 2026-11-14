import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { EmptyState, PageHeader, StatusBadge, TableCard, formatDate, td, th } from "@/components/admin/ui";

const FILTERS = ["ALL", "OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"] as const;
type Filter = (typeof FILTERS)[number];

export default async function AdminTicketsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireAdmin();
  const { status } = await searchParams;
  const active: Filter = FILTERS.includes(status as Filter) ? (status as Filter) : "ALL";

  const [tickets, grouped] = await Promise.all([
    prisma.supportTicket.findMany({
      where: active === "ALL" ? {} : { status: active },
      include: {
        client: { select: { name: true, email: true } },
        project: { select: { name: true } },
      },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.supportTicket.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  const counts: Record<string, number> = Object.fromEntries(grouped.map((g) => [g.status, g._count._all]));
  const total = grouped.reduce((s, g) => s + g._count._all, 0);

  return (
    <div>
      <PageHeader title="Support tickets" />

      <div className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f}
            href={f === "ALL" ? "/admin/tickets" : `/admin/tickets?status=${f}`}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
              active === f
                ? "border-charcoal bg-charcoal text-white"
                : "border-line bg-surface text-muted hover:text-ink"
            }`}
          >
            {f === "ALL" ? "All" : f.charAt(0) + f.slice(1).toLowerCase().replace("_", " ")}{" "}
            <span className="opacity-60">{f === "ALL" ? total : (counts[f] ?? 0)}</span>
          </Link>
        ))}
      </div>

      {tickets.length === 0 ? (
        <EmptyState title="No tickets here" hint="Nothing matches this filter." />
      ) : (
        <TableCard>
          <table className="w-full text-sm">
            <thead className="border-b border-line bg-sand/60">
              <tr>
                <th className={th}>Subject</th>
                <th className={th}>Client</th>
                <th className={th}>Project</th>
                <th className={th}>Priority</th>
                <th className={th}>Status</th>
                <th className={th}>Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {tickets.map((t) => (
                <tr key={t.id} className="transition hover:bg-sand/40">
                  <td className={td}>
                    <Link href={`/admin/tickets/${t.id}`} className="font-medium hover:underline">
                      {t.subject}
                    </Link>
                  </td>
                  <td className={`${td} text-muted`}>{t.client.name || t.client.email}</td>
                  <td className={`${td} text-muted`}>{t.project.name}</td>
                  <td className={td}>
                    <StatusBadge status={t.priority} />
                  </td>
                  <td className={td}>
                    <StatusBadge status={t.status} />
                  </td>
                  <td className={`${td} whitespace-nowrap text-muted`}>{formatDate(t.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>
      )}
    </div>
  );
}
