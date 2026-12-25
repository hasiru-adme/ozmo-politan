"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  PayPalProvider,
  PayPalOneTimePaymentButton,
  OnApproveDataOneTimePayments,
} from "@paypal/react-paypal-js/sdk-v6";
import { createCustomPayment } from "@/app/actions/project";
import { createOrder, captureOrder } from "@/lib/paypal-actions";

type Success = { amount: string; reason: string };

export default function CustomPaymentForm({ projectId }: { projectId: string }) {
  const router = useRouter();

  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [installmentId, setInstallmentId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState<Success | null>(null);

  function resetForm() {
    setAmount("");
    setReason("");
    setInstallmentId(null);
    setError("");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await createCustomPayment({
        projectId,
        amount: Number(amount),
        reason,
      });
      setInstallmentId(res.installmentId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  async function handleApprove({ orderId }: OnApproveDataOneTimePayments) {
    try {
      const { ok, pending, review } = await captureOrder(orderId);
      if (!ok) {
        setError(pending || review ? "Your payment is being checked. Please do not pay again; contact us if it does not update." : "Payment failed, please try again.");
        return;
      }

      // Popup data kalin save karanna (reset wenakota amount/reason nathi wenawa)
      const paid: Success = {
        amount: Number(amount).toFixed(2),
        reason,
      };

      // PayPal button eka onApprove iwara wenakan unmount wenna epa
      setTimeout(() => {
        resetForm(); // form reset
        setSuccess(paid); // success popup
        router.refresh(); // Custom Payments table update
      }, 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment failed");
    }
  }

  return (
    <>
      {installmentId ? (
        <div>
          <p className="mb-1 text-sm font-semibold">
            AUD {Number(amount).toFixed(2)}
          </p>
          <p className="mb-3 text-sm text-muted">{reason}</p>

          <div className="max-w-xs">
            <PayPalProvider
              clientId={process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID!}
              environment={
                (process.env.NEXT_PUBLIC_PAYPAL_ENVIRONMENT as
                  | "sandbox"
                  | "production") ?? "sandbox"
              }
              components={["paypal-payments"]}
              pageType="checkout"
            >
              <PayPalOneTimePaymentButton
                createOrder={async () => {
                  const { id } = await createOrder(installmentId);
                  return { orderId: id };
                }}
                onApprove={handleApprove}
                presentationMode="auto"
              />
            </PayPalProvider>
          </div>

          <button
            type="button"
            onClick={resetForm}
            className="mt-3 text-xs text-muted underline"
          >
            Cancel and edit
          </button>

          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <input
            type="number"
            min={10}
            max={10000}
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Amount (AUD)"
            required
            className="w-full rounded-xl border border-black/10 px-4 py-3 text-sm"
          />
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason for this payment (eg. extra pages, additional feature)"
            required
            rows={3}
            maxLength={300}
            className="w-full rounded-xl border border-black/10 px-4 py-3 text-sm"
          />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-ink px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
          >
            {loading ? "Preparing..." : "Continue to payment"}
          </button>
        </form>
      )}

      {/* Success popup */}
      {success && (
        <div
          data-lenis-prevent
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto overscroll-contain bg-black/40 p-4"
          onClick={() => setSuccess(null)}
        >
          <div
            className="my-auto w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-sage/20 text-2xl text-sage-dark">
              ✓
            </div>
            <h3 className="text-lg font-semibold">Payment successful</h3>
            <p className="mt-2 text-sm text-sage-dark">
              AUD {success.amount} received.
            </p>
            <p className="mt-1 text-sm text-muted">{success.reason}</p>
            <button
              type="button"
              onClick={() => setSuccess(null)}
              className="mt-5 w-full rounded-full bg-ink px-5 py-3 text-sm font-bold text-white"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
}