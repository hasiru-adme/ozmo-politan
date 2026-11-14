"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/Toast";
import { btnAccent, inputClass } from "@/components/admin/ui";

export default function PaymentPlanForm({ projectId, totalValue }: { projectId: string; totalValue: string }) {
  const router = useRouter();
  const toast = useToast();
  const [type, setType] = useState<"FULL" | "INSTALLMENTS">("FULL");
  const [months, setMonths] = useState("6");
  const [loading, setLoading] = useState(false);

  const amount = parseFloat(totalValue);
  const canCreate = Number.isFinite(amount) && amount > 0;

  async function createPlan() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/payment-plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          type,
          totalAmount: amount,
          numberOfMonths: type === "FULL" ? 1 : parseInt(months, 10),
        }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || "Failed");
      toast("Payment plan created");
      router.refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-xl border border-dashed border-line p-4">
      <h3 className="text-sm font-semibold">Payment plan</h3>
      {!canCreate ? (
        <p className="mt-1 text-sm text-muted">Set a project value above 0 (Edit) before creating a payment plan.</p>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <select value={type} onChange={(e) => setType(e.target.value as "FULL" | "INSTALLMENTS")} className={`${inputClass} !w-auto`}>
            <option value="FULL">Pay in full</option>
            <option value="INSTALLMENTS">Installments</option>
          </select>

          {type === "INSTALLMENTS" && (
            <select value={months} onChange={(e) => setMonths(e.target.value)} className={`${inputClass} !w-auto`}>
              {[3, 6, 12, 24].map((m) => (
                <option key={m} value={m}>
                  {m} months
                </option>
              ))}
            </select>
          )}

          <button onClick={createPlan} disabled={loading} className={btnAccent}>
            {loading ? "Creating..." : "Create payment plan"}
          </button>
        </div>
      )}
    </section>
  );
}
