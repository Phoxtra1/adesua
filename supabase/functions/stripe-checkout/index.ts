import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

/**
 * Stripe checkout Edge Function.
 *
 * Server-side creation of real Stripe Checkout Sessions using canonical USD pricing.
 * Stripe secret key remains server-side only (STRIPE_SECRET_KEY).
 */

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const SUBSCRIPTION_USD: Record<string, number> = {
  basic: 6.99,
  growth: 12.99,
  pro: 19.99,
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const stripeSecretKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeSecretKey) {
      return json({ error: "Stripe secret key (STRIPE_SECRET_KEY) is not configured on the server." }, 500);
    }

    const body = await req.json().catch(() => ({}));
    const plan = typeof body.plan === "string" ? body.plan.toLowerCase() : null;
    const itemTitle = typeof body.item_title === "string" ? body.item_title : null;
    const amountUsdParam = Number(body.amount_usd);

    let amountUsd = 0;
    let isSubscription = false;

    if (plan && SUBSCRIPTION_USD[plan]) {
      amountUsd = SUBSCRIPTION_USD[plan];
      isSubscription = true;
    } else if (Number.isFinite(amountUsdParam) && amountUsdParam > 0) {
      amountUsd = amountUsdParam;
      isSubscription = false;
    } else {
      return json({ error: "Invalid plan or USD amount for Stripe checkout." }, 400);
    }

    const email = typeof body.email === "string" && body.email.includes("@") ? body.email : undefined;
    const cancelUrl = typeof body.cancel_url === "string" ? body.cancel_url : "https://as.amineva.com/dashboard/subscription";
    const successUrl = typeof body.success_url === "string" ? body.success_url : "https://as.amineva.com/dashboard/subscription?status=success";

    const unitAmountCents = Math.round(amountUsd * 100);

    const title = itemTitle || (plan ? `Adesua ${plan.toUpperCase()} Subscription` : "Adesua Purchase");

    const formData = new URLSearchParams();
    formData.append("payment_method_types[0]", "card");
    formData.append("mode", isSubscription ? "subscription" : "payment");
    formData.append("success_url", successUrl);
    formData.append("cancel_url", cancelUrl);

    if (email) {
      formData.append("customer_email", email);
    }

    if (isSubscription) {
      formData.append("line_items[0][price_data][currency]", "usd");
      formData.append("line_items[0][price_data][product_data][name]", title);
      formData.append("line_items[0][price_data][unit_amount]", unitAmountCents.toString());
      formData.append("line_items[0][price_data][recurring][interval]", "month");
      formData.append("line_items[0][quantity]", "1");
    } else {
      formData.append("line_items[0][price_data][currency]", "usd");
      formData.append("line_items[0][price_data][product_data][name]", title);
      formData.append("line_items[0][price_data][unit_amount]", unitAmountCents.toString());
      formData.append("line_items[0][quantity]", "1");
    }

    if (plan) {
      formData.append("metadata[plan]", plan);
    }
    if (body.item_id) {
      formData.append("metadata[item_id]", String(body.item_id));
    }
    if (body.item_type) {
      formData.append("metadata[item_type]", String(body.item_type));
    }
    if (body.organization_id) {
      formData.append("metadata[organization_id]", String(body.organization_id));
    }

    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${stripeSecretKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: formData.toString(),
    });

    const data = await res.json();

    if (!res.ok || !data?.url) {
      const msg = data?.error?.message || "Failed to create Stripe Checkout Session";
      return json({ error: msg }, res.status || 400);
    }

    return json({
      checkout_url: data.url,
      session_id: data.id,
    });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "Unknown error in stripe-checkout" }, 500);
  }
});
