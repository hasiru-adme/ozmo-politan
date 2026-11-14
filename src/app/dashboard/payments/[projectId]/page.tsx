import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { loadBilling, fmtMoney, fmtDate } from "@/lib/billing";
import PayInstallmentButton from "@/components/PayInstallmentButton";
import CustomPaymentForm from "@/components/CustomPaymentForm";

const statusStyles: Record<string, string> = {
  PAID: "bg-sage/20 text-sage-dark",
  COMPLETED: "bg-sage/20 text-sage-dark",
  PENDING: "bg-gold-light text-gold-dark",
  OVERDUE: "bg-red-500 text-white",
  FAILED: "bg-red-50 text-red-500",
  REFUNDED: "bg-gray-100 text-gray-600",
};

function Badge({ status }: { status: string }) {
  return (
    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusStyles[status] || "bg-gray-100 text-gray-600"}`}>
      {status}
    </span>
  );
}

export default async function ProjectPaymentsPage({ params }: { params: Promise<{ projectId: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { projectId } = await params;
  // loadBilling only returns projects that belong to this client
  const [p] = await loadBilling(user.id, projectId);
  if (!p) notFound();

  const pkg = p.installments.filter((i) => i.kind === "package");
  const custom = p.installments.filter((i) => i.kind === "custom");
  const pct = p.total > 0 ? Math.min(100, Math.round((p.paid / p.total) * 100)) : 0;
  const isOverdue = p.state === "OVERDUE";

  return (
    <div className="p-6 max-w-3xl">
      <Link href="/dashboard/payments" className="text-sm text-sage-dark hover:underline">
        ← All payments
      </Link>

      <div className="mt-3 mb-6">
        <h1 className="text-2xl font-semibold">{p.name}</h1>
        <p className="text-sm text-sage-dark mt-1">
          Purchased {fmtDate(p.createdAt)} · Ref {p.ref}
        </p>
      </div>

      {isOverdue && (
        <div className="mb-6 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-600">
          ⚠ You have {p.overdueCount} overdue payment{p.overdueCount > 1 ? "s" : ""} totalling{" "}
          <strong>{fmtMoney(p.currency, p.overdueAmount)}</strong>. Please pay as soon as you can.
        </div>
      )}

      {!p.hasPlan ? (
        <div className="p-6 rounded-xl bg-sage-light/40 text-center text-sage-dark text-sm mb-6">
          Quote pending. We&apos;ll notify you once your payment plan is ready.
        </div>
      ) : (
        <>
          {/* Summary */}
          <div className="bg-white border border-sage-light rounded-xl p-6 mb-6">
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-xs text-sage-dark">Total</p>
                <p className="font-semibold mt-1">{fmtMoney(p.currency, p.total)}</p>
              </div>
              <div>
                <p className="text-xs text-sage-dark">Paid</p>
                <p className="font-semibold mt-1">{fmtMoney(p.currency, p.paid)}</p>
              </div>
              <div>
                <p className="text-xs text-sage-dark">Remaining</p>
                <p className={`font-semibold mt-1 ${isOverdue ? "text-red-600" : ""}`}>
                  {fmtMoney(p.currency, p.outstanding)}
                </p>
              </div>
            </div>
            <div className="mt-4 h-1.5 w-full rounded-full bg-sage-light overflow-hidden">
              <div className={`h-full ${isOverdue ? "bg-red-500" : "bg-sage-dark"}`} style={{ width: `${pct}%` }} />
            </div>
          </div>

          {/* Installment schedule */}
          {pkg.length > 0 && (
            <div className="bg-white border border-sage-light rounded-xl p-6 mb-6">
              <h3 className="font-medium text-lg mb-4">Installment Schedule</h3>
              <div className="flex flex-col gap-2">
                {pkg.map((i) => {
                  const isNext = p.next?.id === i.id;
                  return (
                    <div
                      key={i.id}
                      className={`px-4 py-3 rounded-lg ${i.overdue ? "bg-red-50 border border-red-200" : "bg-gray-50"}`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium">{i.label}</p>
                          <p className={`text-xs ${i.overdue ? "text-red-500 font-medium" : "text-sage-dark"}`}>
                            {i.status === "PAID" && i.paidAt
                              ? `Paid ${fmtDate(i.paidAt)}`
                              : `${i.overdue ? "Overdue since" : "Due"} ${fmtDate(i.dueDate)}`}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-medium">{fmtMoney(i.currency, i.amount)}</span>
                          <Badge status={i.overdue ? "OVERDUE" : i.status} />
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

          {/* Custom payments */}
          {custom.length > 0 && (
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
                  {custom.map((i) => (
                    <tr key={i.id} className="border-b border-sage-light last:border-0 align-top">
                      <td className="py-2.5">{fmtDate(i.paidAt ?? i.dueDate)}</td>
                      <td className="py-2.5 pr-3">{i.label.replace(/^Custom: /, "")}</td>
                      <td className="py-2.5 font-medium whitespace-nowrap">{fmtMoney(i.currency, i.amount)}</td>
                      <td className="py-2.5">
                        {i.status === "PAID" ? (
                          <Badge status="PAID" />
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
        </>
      )}

      {/* Payment history for THIS purchase */}
      {p.hasPlan && (
        <div className="bg-white border border-sage-light rounded-xl p-6 mb-6">
          <h3 className="font-medium text-lg mb-4">Payment history</h3>
          {p.payments.length === 0 ? (
            <p className="text-sm text-sage-dark">No payments made yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-sage-light text-left">
                  <th className="py-2 font-medium text-sage-dark">Date</th>
                  <th className="py-2 font-medium text-sage-dark">For</th>
                  <th className="py-2 font-medium text-sage-dark">Amount</th>
                  <th className="py-2 font-medium text-sage-dark">Status</th>
                </tr>
              </thead>
              <tbody>
                {p.payments.map((x) => (
                  <tr key={x.id} className="border-b border-sage-light last:border-0 align-top">
                    <td className="py-2.5 whitespace-nowrap">{fmtDate(x.date)}</td>
                    <td className="py-2.5 pr-3 text-sage-dark">{x.label}</td>
                    <td className="py-2.5 font-medium whitespace-nowrap">{fmtMoney(x.currency, x.amount)}</td>
                    <td className="py-2.5">
                      <Badge status={x.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Custom payment form */}
      {p.hasPlan && (
        <div className="bg-white border border-sage-light rounded-xl p-6">
          <h3 className="font-medium text-lg mb-1">Make a custom payment</h3>
          <p className="text-sm text-sage-dark mb-4">
            Pay for extra work, add-ons or a top-up. Add a reason so we can match it to your project.
          </p>
          <CustomPaymentForm projectId={p.id} />
        </div>
      )}
    </div>
  );
}
