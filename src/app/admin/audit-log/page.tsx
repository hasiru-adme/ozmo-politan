import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import {
  Badge,
  EmptyState,
  PageHeader,
  TableCard,
  formatDate,
  label,
  td,
  th,
  type Tone,
} from "@/components/admin/ui";

const ACTION_TONE: Record<string, Tone> = {
  PROJECT_CREATED: "green",
  PROJECT_UPDATED: "blue",
  PROJECT_DELETED: "red",
  PAYMENT_PLAN_CREATED: "accent",
  CUSTOM_PAYMENT_CREATED: "accent",
  DOCUMENT_UPLOADED: "teal",
  DOCUMENT_DELETED: "red",
  TICKET_STATUS_CHANGED: "purple",
};

const PAGE_SIZE = 30;

function summarise(meta: unknown) {
  if (!meta || typeof meta !== "object") return "-";
  const parts = Object.entries(meta as Record<string, unknown>).map(
    ([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`
  );
  return parts.length ? parts.join(" · ") : "-";
}

export default async function AuditLogPage({
  searchParams,
}: {
  searchParams: Promise<{ action?: string; page?: string }>;
}) {
  await requireAdmin();
  const { action, page } = await searchParams;

  // "?page=abc" used to give NaN -> Prisma crash. Always end up with an integer >= 1.
  const currentPage = Math.max(1, Number.parseInt(page ?? "1", 10) || 1);
  const where = action ? { action } : {};

  const [logs, total, actionTypes] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({ distinct: ["action"], select: { action: true }, orderBy: { action: "asc" } }),
  ]);

  const actorIds = [...new Set(logs.map((l) => l.actorId).filter(Boolean))] as string[];
  const actors = await prisma.user.findMany({
    where: { id: { in: actorIds } },
    select: { id: true, name: true, email: true },
  });
  const actorMap = new Map(actors.map((a) => [a.id, a.name || a.email]));

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = (p: number) =>
    `/admin/audit-log?${new URLSearchParams({ ...(action ? { action } : {}), page: String(p) })}`;

  const chip = (active: boolean) =>
    `rounded-full border px-3 py-1.5 text-xs font-medium transition ${
      active ? "border-charcoal bg-charcoal text-white" : "border-line bg-surface text-muted hover:text-ink"
    }`;

  return (
    <div>
      <PageHeader title="Audit log" description="Every important change made in the admin panel." />

      <div className="mb-5 flex flex-wrap gap-2">
        <Link href="/admin/audit-log" className={chip(!action)}>
          All
        </Link>
        {actionTypes.map((a) => (
          <Link key={a.action} href={`/admin/audit-log?action=${encodeURIComponent(a.action)}`} className={chip(action === a.action)}>
            {label(a.action)}
          </Link>
        ))}
      </div>

      {logs.length === 0 ? (
        <EmptyState title="No audit log entries found" />
      ) : (
        <>
          <TableCard>
            <table className="w-full text-sm">
              <thead className="border-b border-line bg-sand/60">
                <tr>
                  <th className={th}>Time</th>
                  <th className={th}>Actor</th>
                  <th className={th}>Action</th>
                  <th className={th}>Target</th>
                  <th className={th}>Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {logs.map((log) => {
                  const details = summarise(log.metadata);
                  return (
                    <tr key={log.id} className="transition hover:bg-sand/40">
                      <td className={`${td} whitespace-nowrap text-muted`}>{formatDate(log.createdAt, true)}</td>
                      <td className={td}>
                        {log.actorId ? (
                          (actorMap.get(log.actorId) ?? "Deleted user")
                        ) : (
                          <span className="text-muted">System</span>
                        )}
                      </td>
                      <td className={td}>
                        <Badge tone={ACTION_TONE[log.action] ?? "neutral"}>{label(log.action)}</Badge>
                      </td>
                      <td className={`${td} whitespace-nowrap text-muted`}>
                        {log.targetType ? `${log.targetType} · ${log.targetId?.slice(-6).toUpperCase()}` : "-"}
                      </td>
                      <td className={`${td} max-w-xs truncate text-xs text-muted`} title={details}>
                        {details}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableCard>

          <div className="mt-4 flex items-center justify-between text-sm">
            <p className="text-muted">
              Page {Math.min(currentPage, totalPages)} of {totalPages} · {total} entries
            </p>
            <div className="flex gap-2">
              {currentPage > 1 && (
                <Link href={href(currentPage - 1)} className="rounded-lg border border-line bg-surface px-3 py-1.5 hover:bg-soft">
                  ← Previous
                </Link>
              )}
              {currentPage < totalPages && (
                <Link href={href(currentPage + 1)} className="rounded-lg border border-line bg-surface px-3 py-1.5 hover:bg-soft">
                  Next →
                </Link>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
