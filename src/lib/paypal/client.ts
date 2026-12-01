import { Client, Environment } from "@paypal/paypal-server-sdk";
import { PAYPAL_IS_PRODUCTION } from "./env";

export const paypalClient = new Client({
  clientCredentialsAuthCredentials: {
    oAuthClientId: process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID!,
    oAuthClientSecret: process.env.PAYPAL_CLIENT_SECRET!,
  },
  environment: PAYPAL_IS_PRODUCTION ? Environment.Production : Environment.Sandbox,
});
