"use client";

import { useRouter } from "next/navigation";
import {
  PayPalProvider,
  PayPalOneTimePaymentButton,
  OnApproveDataOneTimePayments,
} from "@paypal/react-paypal-js/sdk-v6";
import { createOrder, captureOrder } from "@/lib/paypal-actions";

export default function PayInstallmentButton({
  installmentId,
}: {
  installmentId: string;
}) {
  const router = useRouter();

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
          const { id } = await createOrder(installmentId);
          return { orderId: id };
        }}
        onApprove={async ({ orderId }: OnApproveDataOneTimePayments) => {
          const { ok, pending, review } = await captureOrder(orderId);
          if (ok) router.refresh();
          else if (pending || review) alert("Your payment is being checked. Please do not pay again; contact us if it does not update.");
          else alert("Payment failed, please try again.");
        }}
        presentationMode="auto"
      />
    </PayPalProvider>
  );
}