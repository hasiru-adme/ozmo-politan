import { StatusBadge, formatMoney } from "@/components/admin/ui";

export type BillingInstallment = {
  id: string;
  label: string; // "Installment 3 of 12" | "Full payment" | "Custom: reason"
  dueDate: string; // ISO
  amount: string;
  currency: string;
  status: string;
  paidAt: string | null;
};

export type BillingPayment = {
  id: string;
  createdAt: string; // ISO
  label: string;
  amount: string;
  currency: string;
  status: string;
  captureId: string | null;
};

export type Billing = {
  currency: string;
  total: string;
  paid: string;
  paidCount: number;
  installmentCount: number;
  installments: BillingInstallment[];
  payments: BillingPayment[];
};

// YYYY-MM-DD: fixed format so server and browser always render the same text
const day = (iso: string) => iso.slice(0, 10);

export default function PaymentsSection({ billing }: { billing: Billing }) {
  const { currency, total, paid, paidCount, installmentCount, installments, payments } = billing;
  const pct = Number(total) > 0 ? Math.min(100, Math.round((Number(paid) / Number(total)) * 100)) : 0;

  const th = "py-2 pr-3 text-left text-xs font-medium text-muted";

  return (
    <details className="group rounded-xl border border-line bg-sand/30 p-4">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
        <span className="text-sm font-semibold">
          Payments <span className="font-normal text-muted">({paidCount}/{installmentCount} paid)</span>
        </span>
        <span className="text-sm font-medium tabular-nums">
          {formatMoney(paid, currency)} <span className="font-normal text-muted">of {formatMoney(total, currency)}</span>
        </span>
      </summary>

      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-soft">
        <div className="h-full rounded-full bg-green-ink" style={{ width: `${pct}%` }} />
      </div>

      <p className="mb-1 mt-5 text-xs font-medium uppercase tracking-wide text-muted">Installments</p>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-line">
              <th className={th}>For</th>
              <th className={th}>Due</th>
              <th className={th}>Amount</th>
              <th className={th}>Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {installments.map((i) => (
              <tr key={i.id}>
                <td className="py-2 pr-3">{i.label}</td>
                <td className="whitespace-nowrap py-2 pr-3">{day(i.dueDate)}</td>
                <td className="whitespace-nowrap py-2 pr-3 tabular-nums">{formatMoney(i.amount, i.currency)}</td>
                <td className="py-2">
                  <StatusBadge status={i.status} />
                  {i.paidAt && <span className="ml-2 text-muted">{day(i.paidAt)}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mb-1 mt-5 text-xs font-medium uppercase tracking-wide text-muted">Payment history</p>
      {payments.length === 0 ? (
        <p className="text-xs text-muted">No payments yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-line">
                <th className={th}>Date</th>
                <th className={th}>For</th>
                <th className={th}>Amount</th>
                <th className={th}>Status</th>
                <th className={th}>PayPal capture ID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="whitespace-nowrap py-2 pr-3">{day(p.createdAt)}</td>
                  <td className="py-2 pr-3">{p.label}</td>
                  <td className="whitespace-nowrap py-2 pr-3 tabular-nums">{formatMoney(p.amount, p.currency)}</td>
                  <td className="py-2 pr-3">
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="select-all py-2 font-mono text-muted">{p.captureId ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </details>
  );
}
