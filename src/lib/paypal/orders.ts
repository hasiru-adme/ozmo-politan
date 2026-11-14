import {
  OrdersController,
  CheckoutPaymentIntent,
} from "@paypal/paypal-server-sdk";
import { paypalClient } from "./client";

const ordersController = new OrdersController(paypalClient);

export async function createPayPalOrder(opts: {
  installmentId: string;
  amount: string; // "500.00"
  currency: string;
}): Promise<string> {
  const { result } = await ordersController.createOrder({
    body: {
      intent: CheckoutPaymentIntent.Capture,
      purchaseUnits: [
        {
          referenceId: opts.installmentId,
          customId: opts.installmentId,
          amount: { currencyCode: opts.currency, value: opts.amount },
        },
      ],
    },
  });

  if (!result.id) throw new Error("PayPal order creation failed: missing order ID");
  return result.id;
}

// Returns null if PayPal no longer knows the order (expired / invalid)
export async function getPayPalOrder(orderId: string) {
  try {
    const { result } = await ordersController.getOrder({ id: orderId });
    return result;
  } catch {
    return null;
  }
}

export async function capturePayPalOrder(orderId: string) {
  const { result } = await ordersController.captureOrder({ id: orderId });
  return result;
}