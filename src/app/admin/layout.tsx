import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import AdminShell from "@/components/admin/AdminShell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "ADMIN") redirect("/dashboard");

  // Small counters for the sidebar badges
  const [tickets, contacts] = await Promise.all([
    prisma.supportTicket.count({ where: { status: { in: ["OPEN", "IN_PROGRESS"] } } }),
    prisma.contactSubmission.count({ where: { status: "NEW" } }),
  ]);

  return (
    <AdminShell user={{ name: user.name, email: user.email }} badges={{ tickets, contacts }}>
      {children}
    </AdminShell>
  );
}
