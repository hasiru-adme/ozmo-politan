"use client";

import { useRouter } from "next/navigation";
import {
  PayPalProvider,
  PayPalOneTimePaymentButton,
  OnApproveDataOneTimePayments,
} from "@paypal/react-paypal-js/sdk-v6";
import { useToast } from "@/components/Toast";
import { createOrder, captureOrder } from "@/lib/paypal-actions";

export default function PayButton({ installmentId }: { installmentId: string }) {
  const router = useRouter();
  const toast = useToast();

  return (
    <PayPalProvider
      clientId={process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID!}
      environment={
        (process.env.NEXT_PUBLIC_PAYPAL_ENVIRONMENT as "sandbox" | "production") ??
        "sandbox"
      }
      components={["paypal-payments"]}
      pageType="checkout"
    >
      <PayPalOneTimePaymentButton
        createOrder={async () => {
          try {
            const { id } = await createOrder(installmentId);
            return { orderId: id };
          } catch (err) {
            toast(err instanceof Error ? err.message : "Could not start payment", "error");
            throw err;
          }
        }}
        onApprove={async ({ orderId }: OnApproveDataOneTimePayments) => {
          try {
            const { ok, pending, review } = await captureOrder(orderId);
            if (ok) {
              toast("Payment successful");
              router.refresh();
            } else if (pending || review) {
              toast("Your payment is being checked. Please do not pay again; contact us if it does not update.", "error");
            } else {
              toast("Payment failed, please try again", "error");
            }
          } catch (err) {
            toast(err instanceof Error ? err.message : "Payment failed", "error");
          }
        }}
        presentationMode="auto"
      />
    </PayPalProvider>
  );
}