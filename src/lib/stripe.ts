import { callCloudFn } from "@/lib/edgeFn";

export interface StripeCheckoutInit {
  checkout_url: string;
  session_id: string;
}

/** Initiates Stripe hosted checkout session via Edge API using canonical USD price */
export async function startStripeCheckout(input: {
  plan?: string;
  amountUsd?: number;
  itemType?: string;
  itemId?: string;
  itemTitle?: string;
  organizationId?: string;
  userId?: string;
  adesuaId?: string;
  isRenewal?: boolean;
  email?: string;
  cancelUrl?: string;
  successUrl?: string;
}): Promise<StripeCheckoutInit> {
  const res = await callCloudFn<StripeCheckoutInit>("stripe-checkout", {
    action: "init",
    plan: input.plan,
    amount_usd: input.amountUsd,
    item_type: input.itemType,
    item_id: input.itemId,
    item_title: input.itemTitle,
    organization_id: input.organizationId,
    user_id: input.userId,
    adesua_id: input.adesuaId,
    is_renewal: input.isRenewal,
    email: input.email,
    cancel_url: input.cancelUrl || `${window.location.origin}/dashboard/subscription`,
    success_url: input.successUrl || `${window.location.origin}/dashboard/subscription?status=success`,
  });

  if (res?.checkout_url) return res;

  throw new Error("Stripe checkout failed to return a checkout URL.");
}

export async function verifyStripePayment(sessionId: string): Promise<{
  status: string;
  plan?: string | null;
  payment_status?: string;
  error?: string;
}> {
  return callCloudFn<{
    status: string;
    plan?: string | null;
    payment_status?: string;
    error?: string;
  }>("stripe-checkout", {
    action: "verify",
    session_id: sessionId,
  });
}
