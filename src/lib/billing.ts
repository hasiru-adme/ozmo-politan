import { prisma } from "./prisma";

export type BillingInstallment = {
  id: string;
  number: number;
  label: string; // "Installment 3 of 12" | "Full payment" | "Custom: reason"
  kind: "package" | "custom";
  amount: number;
  currency: string;
  dueDate: Date;
  paidAt: Date | null;
  status: string;
  overdue: boolean; // computed: unpaid package installment whose due date has passed
};

export type BillingPayment = {
  id: string;
  date: Date;
  amount: number;
  currency: string;
  status: string;
  label: string;
};

export type ProjectBilling = {
  id: string;
  name: string;
  createdAt: Date;
  ref: string;
  hasPlan: boolean;
  currency: string;
  // package schedule only (custom top-ups are voluntary, so they don't count here)
  total: number;
  paid: number;
  outstanding: number;
  installments: BillingInstallment[];
  payments: BillingPayment[]; // everything except abandoned (PENDING) checkouts, newest first
  previous: BillingPayment | null;
  next: BillingInstallment | null;
  overdueCount: number;
  overdueAmount: number;
  state: "NO_PLAN" | "OVERDUE" | "ACTIVE" | "PAID";
};

export const refOf = (id: string) => id.slice(-6).toUpperCase();

export const fmtMoney = (currency: string, n: number) =>
  `${currency} ${n.toLocaleString("en-AU", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const fmtDate = (d: Date) =>
  new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Loads one client's projects (or a single project) with everything the payment pages need. */
export async function loadBilling(userId: string, projectId?: string): Promise<ProjectBilling[]> {
  const projects = await prisma.project.findMany({
    where: { clientId: userId, ...(projectId ? { id: projectId } : {}) },
    include: {
      paymentPlan: { include: { installments: { orderBy: { installmentNumber: "asc" } } } },
    },
    orderBy: { createdAt: "desc" },
  });
  if (projects.length === 0) return [];

  const installmentIds = projects.flatMap((p) => p.paymentPlan?.installments.map((i) => i.id) ?? []);

  const [customLogs, payments] = await Promise.all([
    prisma.auditLog.findMany({
      where: { action: "CUSTOM_PAYMENT_CREATED", targetId: { in: installmentIds } },
    }),
    prisma.payment.findMany({
      where: { clientId: userId, projectId: { in: projects.map((p) => p.id) }, status: { not: "PENDING" } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const customReason = new Map<string, string>();
  for (const log of customLogs) {
    const meta = log.metadata as { reason?: string } | null;
    if (log.targetId) customReason.set(log.targetId, meta?.reason ?? "");
  }

  const today = startOfToday();

  return projects.map((p) => {
    const all = p.paymentPlan?.installments ?? [];
    const pkgRaw = all.filter((i) => !customReason.has(i.id));

    const installments: BillingInstallment[] = all.map((i) => {
      const isCustom = customReason.has(i.id);
      const pkgIndex = pkgRaw.findIndex((x) => x.id === i.id);
      const unpaid = i.status !== "PAID";
      return {
        id: i.id,
        number: i.installmentNumber,
        label: isCustom
          ? `Custom: ${customReason.get(i.id)}`
          : pkgRaw.length === 1
            ? "Full payment"
            : `Installment ${pkgIndex + 1} of ${pkgRaw.length}`,
        kind: isCustom ? "custom" : "package",
        amount: Number(i.amount),
        currency: i.currency,
        dueDate: i.dueDate,
        paidAt: i.paidAt,
        status: i.status,
        overdue: !isCustom && unpaid && new Date(i.dueDate) < today,
      };
    });

    const labelById = new Map(installments.map((i) => [i.id, i.label]));
    const projectPayments: BillingPayment[] = payments
      .filter((pay) => pay.projectId === p.id)
      .map((pay) => ({
        id: pay.id,
        date: pay.createdAt,
        amount: Number(pay.amount),
        currency: pay.currency,
        status: pay.status,
        label: (pay.installmentId && labelById.get(pay.installmentId)) || "-",
      }));

    const pkg = installments.filter((i) => i.kind === "package");
    const total = pkg.reduce((s, i) => s + i.amount, 0);
    const paid = pkg.filter((i) => i.status === "PAID").reduce((s, i) => s + i.amount, 0);
    const overdue = pkg.filter((i) => i.overdue);
    const next = pkg.find((i) => i.status !== "PAID") ?? null;

    let state: ProjectBilling["state"] = "ACTIVE";
    if (!p.paymentPlan) state = "NO_PLAN";
    else if (overdue.length > 0) state = "OVERDUE";
    else if (pkg.length > 0 && !next) state = "PAID";

    return {
      id: p.id,
      name: p.name,
      createdAt: p.createdAt,
      ref: refOf(p.id),
      hasPlan: !!p.paymentPlan,
      currency: all[0]?.currency ?? "AUD",
      total,
      paid,
      outstanding: total - paid,
      installments,
      payments: projectPayments,
      previous: projectPayments.find((x) => x.status === "COMPLETED") ?? null,
      next,
      overdueCount: overdue.length,
      overdueAmount: overdue.reduce((s, i) => s + i.amount, 0),
      state,
    };
  });
}
