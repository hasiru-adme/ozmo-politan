import { requireAdmin } from "@/lib/session";
import InviteClientForm from "./InviteClientForm";
import { prisma } from "@/lib/prisma";
import { Badge, EmptyState, PageHeader, TableCard, formatDate, td, th } from "@/components/admin/ui";

export default async function ClientsPage() {
  await requireAdmin();
  const clients = await prisma.user.findMany({
    where: { role: "CLIENT" },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      createdAt: true,
      _count: { select: { projects: true } }, // count only - don't load every project row
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <PageHeader title="Clients" description={`${clients.length} registered client${clients.length === 1 ? "" : "s"}`} />

      <InviteClientForm />

      {clients.length === 0 ? (
        <EmptyState title="No clients yet" hint="Invite a client to get started." />
      ) : (
        <TableCard>
          <table className="w-full text-sm">
            <thead className="border-b border-line bg-sand/60">
              <tr>
                <th className={th}>Name</th>
                <th className={th}>Email</th>
                <th className={th}>Phone</th>
                <th className={th}>Projects</th>
                <th className={th}>Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {clients.map((c) => (
                <tr key={c.id} className="transition hover:bg-sand/40">
                  <td className={`${td} font-medium`}>{c.name || "-"}</td>
                  <td className={`${td} text-muted`}>{c.email}</td>
                  <td className={`${td} whitespace-nowrap text-muted`}>{c.phone || "-"}</td>
                  <td className={td}>
                    {c._count.projects > 0 ? (
                      <Badge tone="accent">
                        {c._count.projects} project{c._count.projects > 1 ? "s" : ""}
                      </Badge>
                    ) : (
                      <span className="text-xs text-muted">No projects</span>
                    )}
                  </td>
                  <td className={`${td} whitespace-nowrap text-muted`}>{formatDate(c.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>
      )}
    </div>
  );
}
