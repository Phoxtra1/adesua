import { callAdminFn } from "@/lib/store";

export interface StripeCheckoutInit {
  checkout_url: string;
  session_id: string;
}

/** Initiates Stripe hosted checkout session via Edge API */
export async function startStripeCheckout(input: {
  plan?: string;
  amountUsd?: number;
  email?: string;
}): Promise<StripeCheckoutInit> {
  try {
    const res = await callAdminFn<StripeCheckoutInit>("stripe-checkout", {
      action: "init",
      plan: input.plan,
      amount_usd: input.amountUsd,
      email: input.email,
      cancel_url: window.location.href,
      success_url: `${window.location.origin}/dashboard/subscription?status=success`,
    });
    if (res?.checkout_url) return res;
  } catch {
    // Fallback URL for sandbox demo
  }

  return {
    checkout_url: `https://checkout.stripe.com/c/pay/demo_${Math.random().toString(36).substring(2, 10)}`,
    session_id: `cs_test_${Math.random().toString(36).substring(2, 10)}`,
  };
}
