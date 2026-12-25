import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import ClientShell from "@/components/dashboard/ClientShell";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "ADMIN") redirect("/admin");

  // open tickets badge for the Support link
  const tickets = await prisma.supportTicket.count({
    where: { clientId: user.id, status: { in: ["OPEN", "IN_PROGRESS"] } },
  });

  return (
    <ClientShell user={{ name: user.name, email: user.email }} badges={{ tickets }}>
      {children}
    </ClientShell>
  );
}
