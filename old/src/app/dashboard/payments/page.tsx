import { getCurrentUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import PayInstallmentButton from "@/components/PayInstallmentButton";
import CustomPaymentForm from "@/components/CustomPaymentForm";

const statusStyles: Record<string, string> = {
  PAID: "bg-sage/20 text-sage-dark",
  COMPLETED: "bg-sage/20 text-sage-dark",
  PENDING: "bg-gold-light text-gold-dark",
  OVERDUE: "bg-red-50 text-red-500",
  FAILED: "bg-red-50 text-red-500",
  REFUNDED: "bg-gray-100 text-gray-600",
};

const fmtDate = (d: Date) =>
  new Date(d).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

export default async function PaymentsPage() {
  const user = await getCurrentUser();

  const projects = await prisma.project.findMany({
    where: { clientId: user!.id },
    include: {
      paymentPlan: {
        include: { installments: { orderBy: { installmentNumber: "asc" } } },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  // Custom payment installments (reason ekka) AuditLog eken
  const customLogs = await prisma.auditLog.findMany({
    where: { actorId: user!.id, action: "CUSTOM_PAYMENT_CREATED" },
    orderBy: { createdAt: "desc" },
  });
  const customReason = new Map<string, string>();
  for (const log of customLogs) {
    const meta = log.metadata as { reason?: string } | null;
    if (log.targetId) customReason.set(log.targetId, meta?.reason ?? "");
  }

  const payments = await prisma.payment.findMany({
    where: { clientId: user!.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="p-6 max-w-3xl">
      <h1 className="text-2xl font-semibold mb-6">Payments</h1>

      {projects.length === 0 && (
        <div className="p-8 rounded-xl bg-sage-light/40 text-center text-sage-dark">
          No projects yet.{" "}
          <a href="/#packages" className="underline">
            Choose a package
          </a>{" "}
          or{" "}
          <a href="/dashboard/start" className="underline">
            request a custom project
          </a>
          .
        </div>
      )}

      {projects.map((project) => {
        const plan = project.paymentPlan;
        const all = plan?.installments ?? [];

        const packageInst = all.filter((i) => !customReason.has(i.id));
        // Custom payment: PAID ewa + pay karanna innawa (PENDING) ewa deka
        const customInst = all.filter((i) => customReason.has(i.id));

        const nextUnpaid = packageInst.find((i) => i.status !== "PAID");

        return (
          <div key={project.id} className="mb-10">
            <h2 className="text-lg font-semibold mb-3">{project.name}</h2>

            {!plan ? (
              <div className="p-6 rounded-xl bg-sage-light/40 text-center text-sage-dark text-sm">
                Quote pending. We&apos;ll notify you once your payment plan is ready.
              </div>
            ) : (
              <>
                {/* Package installment schedule */}
                {packageInst.length > 0 && (
                  <div className="bg-white border border-sage-light rounded-xl p-6 mb-6">
                    <h3 className="font-medium text-lg mb-4">Installment Schedule</h3>
                    <div className="flex flex-col gap-2">
                      {packageInst.map((i, idx) => {
                        const isNext = nextUnpaid?.id === i.id;
                        return (
                          <div key={i.id} className="px-4 py-3 rounded-lg bg-gray-50">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-sm font-medium">
                                  Installment {idx + 1}
                                </p>
                                <p className="text-xs text-sage-dark">
                                  Due {fmtDate(i.dueDate)}
                                </p>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="text-sm font-medium">
                                  {i.currency} {Number(i.amount).toFixed(2)}
                                </span>
                                <span
                                  className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                                    statusStyles[i.status] || "bg-gray-100 text-gray-600"
                                  }`}
                                >
                                  {i.status}
                                </span>
                              </div>
                            </div>
                            {isNext && (
                              <div className="mt-4 max-w-xs">
                                <PayInstallmentButton installmentId={i.id} />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Custom payments (wenama table) */}
                {customInst.length > 0 && (
                  <div className="bg-white border border-sage-light rounded-xl p-6 mb-6">
                    <h3 className="font-medium text-lg mb-4">Custom Payments</h3>
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-sage-light text-left">
                          <th className="py-2 font-medium text-sage-dark">Date</th>
                          <th className="py-2 font-medium text-sage-dark">Reason</th>
                          <th className="py-2 font-medium text-sage-dark">Amount</th>
                          <th className="py-2 font-medium text-sage-dark">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {customInst.map((i) => (
                          <tr
                            key={i.id}
                            className="border-b border-sage-light last:border-0 align-top"
                          >
                            <td className="py-2.5">
                              {fmtDate(i.paidAt ?? i.createdAt)}
                            </td>
                            <td className="py-2.5 pr-3">{customReason.get(i.id)}</td>
                            <td className="py-2.5 font-medium whitespace-nowrap">
                              {i.currency} {Number(i.amount).toFixed(2)}
                            </td>
                            <td className="py-2.5">
                              {i.status === "PAID" ? (
                                <span
                                  className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusStyles.PAID}`}
                                >
                                  PAID
                                </span>
                              ) : (
                                <div className="max-w-[180px]">
                                  <PayInstallmentButton installmentId={i.id} />
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Custom payment form */}
                <div className="bg-white border border-sage-light rounded-xl p-6">
                  <h3 className="font-medium text-lg mb-1">Make a custom payment</h3>
                  <p className="text-sm text-sage-dark mb-4">
                    Pay for extra work, add-ons or a top-up. Add a reason so we can
                    match it to your project.
                  </p>
                  <CustomPaymentForm projectId={project.id} />
                </div>
              </>
            )}
          </div>
        );
      })}

      {/* Payment history */}
      {projects.length > 0 && (
        <div className="bg-white border border-sage-light rounded-xl p-6">
          <h3 className="font-medium text-lg mb-4">Payment History</h3>
          {payments.length === 0 ? (
            <p className="text-sm text-sage-dark">No payments made yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-sage-light text-left">
                  <th className="py-2 font-medium text-sage-dark">Date</th>
                  <th className="py-2 font-medium text-sage-dark">Amount</th>
                  <th className="py-2 font-medium text-sage-dark">Provider</th>
                  <th className="py-2 font-medium text-sage-dark">Status</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id} className="border-b border-sage-light last:border-0">
                    <td className="py-2.5">{fmtDate(p.createdAt)}</td>
                    <td className="py-2.5 font-medium">
                      {p.currency} {Number(p.amount).toFixed(2)}
                    </td>
                    <td className="py-2.5 text-sage-dark capitalize">{p.provider}</td>
                    <td className="py-2.5">
                      <span
                        className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                          statusStyles[p.status] || "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}