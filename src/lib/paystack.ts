import { callAdminFn } from "@/lib/store";

export interface Quote {
  country: string;
  currency: string;
  rate: number;
  amount_usd: number;
  amount_local: number;
  plan_quotes: Record<string, number>;
}

export interface CheckoutInit {
  authorization_url: string;
  reference: string;
  currency: string;
  amount_local: number;
  amount_usd: number;
  country: string;
}

/** Display-only conversion of a USD price into the buyer's local currency. */
export async function getQuote(amountUsd = 0): Promise<Quote> {
  return callAdminFn<Quote>("paystack-checkout", {
    action: "quote",
    amount_usd: amountUsd,
  });
}

/** Creates a Paystack transaction and returns the hosted checkout URL. */
export async function startCheckout(input: {
  plan?: string;
  amountUsd?: number;
  itemType?: string;
  itemId?: string;
  itemTitle?: string;
}): Promise<CheckoutInit> {
  return callAdminFn<CheckoutInit>("paystack-checkout", {
    action: "init",
    plan: input.plan,
    amount_usd: input.amountUsd,
    item_type: input.itemType,
    item_id: input.itemId,
    item_title: input.itemTitle,
    callback_url: `${window.location.origin}/dashboard/subscription`,
  });
}

export async function verifyPayment(reference: string) {
  return callAdminFn<{ status: string; plan?: string; message?: string }>(
    "paystack-checkout",
    { action: "verify", reference },
  );
}
