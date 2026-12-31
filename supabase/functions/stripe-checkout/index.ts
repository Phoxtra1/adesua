import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { evaluateBackendDiscount, recordPromotionRedemption } from "../_shared/discount.ts";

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

    const url = Deno.env.get("SUPABASE_URL")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(url, service);

    const body = await req.json().catch(() => ({}));
    const action = String(body.action ?? "init");

    if (action === "verify") {
      const sessionId = typeof body.session_id === "string" ? body.session_id.trim() : "";
      if (!sessionId) return json({ error: "Missing session_id." }, 400);

      const res = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, {
        headers: { Authorization: `Bearer ${stripeSecretKey}` },
      });
      const data = await res.json();

      if (!res.ok || !data?.id) {
        return json({ error: data?.error?.message || "Failed to retrieve Stripe session." }, res.status || 400);
      }

      const paymentStatus = data.payment_status;
      const status = paymentStatus === "paid" ? "success" : "pending";
      const plan = data.metadata?.plan || null;

      if (status === "success") {
        const email = data.customer_email || data.customer_details?.email;
        if (email) {
          const { data: profile } = await admin
            .from("profiles")
            .select("id")
            .eq("email", email)
            .maybeSingle();

          if (profile && plan) {
            const periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
            const { data: existing } = await admin
              .from("subscriptions")
              .select("id")
              .eq("user_id", profile.id)
              .maybeSingle();

            const sub = {
              user_id: profile.id,
              plan,
              status: "active",
              provider: "stripe",
              provider_ref: sessionId,
              period_start: new Date().toISOString(),
              period_end: periodEnd,
              seats: 1,
            };

            if (existing) {
              await admin.from("subscriptions").update(sub).eq("id", existing.id);
            } else {
              await admin.from("subscriptions").insert(sub);
            }
            await admin.from("profiles").update({ plan }).eq("id", profile.id);
          }
        }

        // Record promotion redemption if promo metadata exists
        const promoId = data.metadata?.promo_id;
        if (promoId) {
          await recordPromotionRedemption(admin, {
            promotionId: promoId,
            promotionName: data.metadata?.promo_title,
            product: data.metadata?.promo_product === "EXAMINER" ? "EXAMINER" : "CAREER_DEVELOPMENT",
            userId: data.metadata?.user_id || null,
            schoolId: data.metadata?.organization_id || null,
            eligibilityType: data.metadata?.promo_eligibility,
            originalPrice: Number(data.metadata?.promo_original_price || 0),
            discountPercent: Number(data.metadata?.promo_percent || 0),
            discountAmount: Number(data.metadata?.promo_discount_amount || 0),
            finalAmount: Number(data.amount_total ? data.amount_total / 100 : 0),
            paymentProvider: "stripe",
          });
        }
      }

      return json({
        status,
        plan,
        payment_status: paymentStatus,
        customer_email: data.customer_email || data.customer_details?.email,
      });
    }

    const plan = typeof body.plan === "string" ? body.plan.toLowerCase() : null;
    const itemTitle = typeof body.item_title === "string" ? body.item_title : null;
    const amountUsdParam = Number(body.amount_usd);
    const itemType = typeof body.item_type === "string" ? body.item_type : null;
    const organizationId = typeof body.organization_id === "string" ? body.organization_id : null;
    const userId = typeof body.user_id === "string" ? body.user_id : null;
    const adesuaId = typeof body.adesua_id === "string" ? body.adesua_id : null;
    const isRenewal = Boolean(body.is_renewal);

    let originalPriceUsd = 0;
    let isSubscription = false;

    if (plan && SUBSCRIPTION_USD[plan]) {
      originalPriceUsd = SUBSCRIPTION_USD[plan];
      isSubscription = true;
    } else if (Number.isFinite(amountUsdParam) && amountUsdParam > 0) {
      originalPriceUsd = amountUsdParam;
      isSubscription = false;
    } else {
      return json({ error: "Invalid plan or USD amount for Stripe checkout." }, 400);
    }

    // Determine product type for discount evaluation
    const productCategory: 'EXAMINER' | 'CAREER_DEVELOPMENT' = itemType === "examiner_sub" ? "EXAMINER" : "CAREER_DEVELOPMENT";

    // Backend Authoritative Discount Evaluation
    const discountRes = isOneTimeItem(itemType, body) ? NO_DISCOUNT(originalPriceUsd) : await evaluateBackendDiscount(admin, {
      product: productCategory,
      originalPrice: originalPriceUsd,
      userId,
      adesuaId,
      organizationId,
      isRenewal,
    });

    const finalPayableUsd = discountRes.applicable ? discountRes.finalAmount : originalPriceUsd;

    const email = typeof body.email === "string" && body.email.includes("@") ? body.email : undefined;
    const cancelUrl = typeof body.cancel_url === "string" ? body.cancel_url : "https://as.amineva.com/dashboard/subscription";
    let successUrl = typeof body.success_url === "string" ? body.success_url : "https://as.amineva.com/dashboard/subscription?status=success";
    if (!successUrl.includes("session_id=")) {
      const sep = successUrl.includes("?") ? "&" : "?";
      successUrl = `${successUrl}${sep}session_id={CHECKOUT_SESSION_ID}`;
    }

    const unitAmountCents = Math.round(finalPayableUsd * 100);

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
    if (itemType) {
      formData.append("metadata[item_type]", String(itemType));
    }
    if (organizationId) {
      formData.append("metadata[organization_id]", String(organizationId));
    }
    if (userId) {
      formData.append("metadata[user_id]", String(userId));
    }

    if (discountRes.applicable && discountRes.promotionId) {
      formData.append("metadata[promo_id]", discountRes.promotionId);
      formData.append("metadata[promo_title]", discountRes.promotionName || "");
      formData.append("metadata[promo_product]", productCategory);
      formData.append("metadata[promo_eligibility]", discountRes.eligibilityType || "");
      formData.append("metadata[promo_original_price]", String(originalPriceUsd));
      formData.append("metadata[promo_percent]", String(discountRes.discountPercent));
      formData.append("metadata[promo_discount_amount]", String(discountRes.discountAmount));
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
      original_price_usd: originalPriceUsd,
      final_payable_usd: finalPayableUsd,
      discount_applied: discountRes.applicable,
      discount_percent: discountRes.discountPercent,
    });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "Unknown error in stripe-checkout" }, 500);
  }
});

/** Books and other one-time purchases are never discounted — promotions apply to subscriptions only. */
function isOneTimeItem(itemType: string | null | undefined, body: any): boolean {
  const t = String(itemType || "").toLowerCase();
  if (t === "examiner_sub") return false;
  if (t.includes("book") || t === "one_time") return true;
  return !body?.plan;
}
function NO_DISCOUNT(price: number): any {
  return { applicable: false, finalAmount: price, discountPercent: 0, discountAmount: 0 };
}
