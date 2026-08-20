import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

/**
 * Paystack webhook.
 *
 * Paystack calls this endpoint server-to-server the moment a transaction
 * settles, so a learner who closes the browser before the redirect verification
 * runs still gets their subscription activated.
 *
 * Signature: x-paystack-signature = HMAC-SHA512(raw body, PAYSTACK_SECRET_KEY).
 */

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const toHex = (buf: ArrayBuffer) =>
  Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

async function sign(secret: string, payload: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-512" },
    false,
    ["sign"],
  );
  return toHex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload)));
}

function timingSafeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return out === 0;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);

  try {
    const secret = Deno.env.get("PAYSTACK_SECRET_KEY");
    if (!secret) return json({ error: "paystack not configured" }, 500);

    const raw = await req.text();
    const signature = req.headers.get("x-paystack-signature") ?? "";
    const expected = await sign(secret, raw);
    if (!signature || !timingSafeEqual(signature, expected)) {
      return json({ error: "invalid signature" }, 401);
    }

    const event = JSON.parse(raw);
    const type = String(event?.event ?? "");
    const data = event?.data ?? {};
    const reference = String(data?.reference ?? "");
    if (!reference) return json({ received: true });

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );

    const { data: record } = await admin
      .from("payments")
      .select("*")
      .eq("reference", reference)
      .maybeSingle();

    if (!record) return json({ received: true, unknown_reference: true });

    const success = type === "charge.success" && data?.status === "success";
    const status = success ? "success" : (data?.status ?? "failed");

    // Idempotent: never downgrade an already-successful payment.
    if (record.status === "success") return json({ received: true, already: true });

    await admin
      .from("payments")
      .update({ status, raw: data })
      .eq("reference", reference);

    if (!success) return json({ received: true, status });

    if (record.purchase_type === "plan" && record.plan && record.plan !== "none") {
      const periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      const sub = {
        user_id: record.user_id,
        plan: record.plan,
        status: "active",
        provider: "paystack",
        provider_ref: reference,
        period_start: new Date().toISOString(),
        period_end: periodEnd,
        seats: 1,
      };
      const { data: existing } = await admin
        .from("subscriptions")
        .select("id")
        .eq("user_id", record.user_id)
        .maybeSingle();
      if (existing) {
        await admin.from("subscriptions").update(sub).eq("id", existing.id);
      } else {
        await admin.from("subscriptions").insert(sub);
      }
      await admin.from("profiles").update({ plan: record.plan }).eq("id", record.user_id);
    }

    await admin.from("notifications").insert({
      user_id: record.user_id,
      kind: "system",
      title: "Payment successful",
      body:
        record.purchase_type === "plan"
          ? `Your Adesua ${record.plan} plan is now active.`
          : `Your purchase of "${record.item_title ?? "this resource"}" is confirmed.`,
    });

    await admin.from("audit_log").insert({
      actor_id: record.user_id,
      action: "paystack_webhook",
      target: reference,
      metadata: { plan: record.plan, event: type, currency: record.currency },
    });

    return json({ received: true, status: "success" });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "unknown error" }, 500);
  }
});
