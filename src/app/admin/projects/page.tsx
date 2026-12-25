import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import ProjectForm from "./ProjectForm";
import ProjectList from "./ProjectList";
import type { Billing } from "./PaymentsSection";
import type { ProjectData } from "./types";
import { PageHeader } from "@/components/admin/ui";

export default async function ProjectsPage() {
  await requireAdmin();
  const [clients, projects] = await Promise.all([
    prisma.user.findMany({ where: { role: "CLIENT" }, orderBy: { createdAt: "desc" } }),
    prisma.project.findMany({
      include: {
        client: true,
        milestones: { orderBy: { order: "asc" } },
        paymentPlan: { include: { installments: { orderBy: { installmentNumber: "asc" } } } },
        documents: { orderBy: { createdAt: "desc" } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  // Payments + "custom payment" reasons for all these projects (2 queries total, not per project)
  const installmentIds = projects.flatMap((p) => p.paymentPlan?.installments.map((i) => i.id) ?? []);
  const [payments, customLogs] = await Promise.all([
    prisma.payment.findMany({
      where: { projectId: { in: projects.map((p) => p.id) }, status: { not: "PENDING" } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.auditLog.findMany({
      where: { action: "CUSTOM_PAYMENT_CREATED", targetId: { in: installmentIds } },
    }),
  ]);

  const customReason = new Map<string, string>();
  for (const log of customLogs) {
    const meta = log.metadata as { reason?: string } | null;
    if (log.targetId) customReason.set(log.targetId, meta?.reason ?? "");
  }

  const serializable = projects.map((p) => {
    const all = p.paymentPlan?.installments ?? [];
    const pkg = all.filter((i) => !customReason.has(i.id));

    const labels = new Map<string, string>();
    pkg.forEach((i, idx) =>
      labels.set(i.id, pkg.length === 1 ? "Full payment" : `Installment ${idx + 1} of ${pkg.length}`)
    );
    all
      .filter((i) => customReason.has(i.id))
      .forEach((i) => labels.set(i.id, `Custom: ${customReason.get(i.id)}`));

    const total = all.reduce((s, i) => s + Number(i.amount), 0);
    const paidInst = all.filter((i) => i.status === "PAID");
    const paid = paidInst.reduce((s, i) => s + Number(i.amount), 0);

    const billing: Billing | null = p.paymentPlan
      ? {
          currency: all[0]?.currency ?? "AUD",
          total: total.toFixed(2),
          paid: paid.toFixed(2),
          paidCount: paidInst.length,
          installmentCount: all.length,
          installments: all.map((i) => ({
            id: i.id,
            label: labels.get(i.id) ?? `#${i.installmentNumber}`,
            dueDate: i.dueDate.toISOString(),
            amount: Number(i.amount).toFixed(2),
            currency: i.currency,
            status: i.status,
            paidAt: i.paidAt ? i.paidAt.toISOString() : null,
          })),
          payments: payments
            .filter((pay) => pay.projectId === p.id)
            .map((pay) => ({
              id: pay.id,
              createdAt: pay.createdAt.toISOString(),
              label: (pay.installmentId && labels.get(pay.installmentId)) || "-",
              amount: Number(pay.amount).toFixed(2),
              currency: pay.currency,
              status: pay.status,
              captureId: pay.providerCaptureId,
            })),
        }
      : null;

    const result: ProjectData = {
      id: p.id,
      name: p.name,
      description: p.description,
      status: p.status,
      totalValue: p.totalValue.toString(),
      createdAt: p.createdAt.toISOString(),
      expectedLaunch: p.expectedLaunch ? p.expectedLaunch.toISOString() : null,
      // custom payments witharak nam plan form eka thama penwanawa
      paymentPlan: p.paymentPlan && pkg.length > 0 ? { id: p.paymentPlan.id } : null,
      billing,
      // only what the UI needs (don't ship firebaseUid / phone etc. to the browser)
      client: { name: p.client.name, email: p.client.email },
      milestones: p.milestones.map((m) => ({ id: m.id, title: m.title, completed: m.completed })),
      documents: p.documents.map((d) => ({
        id: d.id,
        fileName: d.fileName,
        fileUrl: d.fileUrl,
        fileSize: d.fileSize,
        mimeType: d.mimeType,
        createdAt: d.createdAt.toISOString(),
      })),
    };
    return result;
  });

  return (
    <div>
      <PageHeader title="Projects" description={`${projects.length} project${projects.length === 1 ? "" : "s"} in total`} />
      <ProjectForm clients={clients.map((c) => ({ id: c.id, name: c.name, email: c.email }))} />
      <ProjectList projects={serializable} />
    </div>
  );
}
