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

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  /** Every delivery is logged — valid or not — so admins can audit the gateway. */
  const logEvent = async (row: Record<string, unknown>) => {
    try {
      await admin.from("paystack_webhook_events").insert(row);
    } catch (_) {
      /* logging must never break the webhook contract */
    }
  };

  try {
    const secret = Deno.env.get("PAYSTACK_SECRET_KEY");
    if (!secret) return json({ error: "paystack not configured" }, 500);

    const raw = await req.text();
    const signature = req.headers.get("x-paystack-signature") ?? "";
    const expected = await sign(secret, raw);
    const parsed = JSON.parse(raw || "{}");
    const eventType = String(parsed?.event ?? "");
    const eventData = parsed?.data ?? {};
    const eventRef = String(eventData?.reference ?? "");

    if (!signature || !timingSafeEqual(signature, expected)) {
      await logEvent({
        event_type: eventType || "unknown",
        reference: eventRef,
        signature_valid: false,
        payment_status: String(eventData?.status ?? ""),
        outcome: "rejected: invalid signature",
        payload: eventData,
      });
      return json({ error: "invalid signature" }, 401);
    }

    const data = eventData;
    const type = eventType;
    const reference = eventRef;
    if (!reference) {
      await logEvent({
        event_type: type,
        reference: "",
        signature_valid: true,
        outcome: "ignored: no reference on event",
        payload: data,
      });
      return json({ received: true });
    }

    // Handle Paystack Transfer Webhooks (transfer.success, transfer.failed, transfer.reversed)
    if (type.startsWith("transfer.")) {
      const transferRef = String(data?.reference || reference);
      const { data: wRecord } = await admin
        .from("referral_withdrawals")
        .select("*")
        .eq("withdrawal_reference", transferRef)
        .maybeSingle();

      if (wRecord) {
        const { data: refProfile } = await admin
          .from("referrers")
          .select("reserved_balance, available_balance, total_paid_out")
          .eq("id", wRecord.referrer_id)
          .maybeSingle();

        const wAmount = Number(wRecord.amount || 0);

        if (type === "transfer.success") {
          await admin
            .from("referral_withdrawals")
            .update({ status: "successful", completed_at: new Date().toISOString() })
            .eq("id", wRecord.id);

          if (refProfile) {
            await admin
              .from("referrers")
              .update({
                reserved_balance: Math.max(0, Number(refProfile.reserved_balance || 0) - wAmount),
                total_paid_out: Number(refProfile.total_paid_out || 0) + wAmount,
              })
              .eq("id", wRecord.referrer_id);
          }
          return json({ received: true, transfer_status: "successful" });
        }

        if (type === "transfer.failed" || type === "transfer.reversed") {
          const reason = String(data?.reason || data?.gateway_response || "Transfer failed or reversed by Paystack.");
          await admin
            .from("referral_withdrawals")
            .update({ status: type === "transfer.failed" ? "failed" : "reversed", failure_reason: reason })
            .eq("id", wRecord.id);

          // Restore funds to available balance
          if (refProfile) {
            await admin
              .from("referrers")
              .update({
                reserved_balance: Math.max(0, Number(refProfile.reserved_balance || 0) - wAmount),
                available_balance: Number(refProfile.available_balance || 0) + wAmount,
              })
              .eq("id", wRecord.referrer_id);
          }
          return json({ received: true, transfer_status: type });
        }
      }
    }

    const { data: record } = await admin
      .from("payments")
      .select("*")
      .eq("reference", reference)
      .maybeSingle();

    if (!record) {
      await logEvent({
        event_type: type,
        reference,
        signature_valid: true,
        payment_status: String(data?.status ?? ""),
        outcome: "ignored: reference not found in payments",
        payload: data,
      });
      return json({ received: true, unknown_reference: true });
    }

    const success = type === "charge.success" && data?.status === "success";
    const status = success ? "success" : (data?.status ?? "failed");

    // Idempotent: never downgrade an already-successful payment.
    if (record.status === "success") {
      await logEvent({
        event_type: type,
        reference,
        signature_valid: true,
        payment_status: record.status,
        user_id: record.user_id,
        plan: record.plan,
        amount_local: record.amount_local,
        currency: record.currency,
        subscription_updated: false,
        outcome: "duplicate: payment already settled",
        payload: data,
      });
      return json({ received: true, already: true });
    }

    await admin
      .from("payments")
      .update({ status, raw: data })
      .eq("reference", reference);

    if (!success) {
      await logEvent({
        event_type: type,
        reference,
        signature_valid: true,
        payment_status: status,
        user_id: record.user_id,
        plan: record.plan,
        amount_local: record.amount_local,
        currency: record.currency,
        subscription_updated: false,
        outcome: `payment not successful (${status}) — no entitlement granted`,
        payload: data,
      });
      return json({ received: true, status });
    }

    let subscriptionUpdated = false;
    if (record.item_type === "examiner_sub" && record.item_id) {
      const planKey = record.item_id.includes("PREMIUM") ? "term_premium" : "term_standard";
      const orgId = data?.metadata?.organization_id || record.raw?.metadata?.organization_id;
      if (orgId) {
        const nowIso = new Date().toISOString();
        const endDate = new Date();
        endDate.setMonth(endDate.getMonth() + 4);
        const endIso = endDate.toISOString();

        const endpoint = Deno.env.get("APPWRITE_ENDPOINT")?.replace(/\/+$/, "");
        const project = Deno.env.get("APPWRITE_PROJECT_ID");
        const apiKey = Deno.env.get("APPWRITE_API_KEY");
        const databaseId = Deno.env.get("APPWRITE_DATABASE_ID") || "adesua-db";

        if (endpoint && project && apiKey) {
          const headers = {
            "X-Appwrite-Project": project,
            "X-Appwrite-Key": apiKey,
            "Content-Type": "application/json",
          };

          try {
            const orgRes = await fetch(`${endpoint}/databases/${databaseId}/collections/examiner_organizations/documents/${encodeURIComponent(orgId)}`, { headers });
            if (orgRes.ok) {
              const orgDoc = await orgRes.json();
              let orgData = {};
              try { orgData = JSON.parse(orgDoc.data_json || "{}"); } catch {}
              const updatedOrgData = {
                ...orgData,
                subscriptionPlan: planKey,
                subscriptionStatus: "active",
                subscriptionStart: nowIso,
                subscriptionEnd: endIso,
              };
              await fetch(`${endpoint}/databases/${databaseId}/collections/examiner_organizations/documents/${encodeURIComponent(orgId)}`, {
                method: "PATCH",
                headers,
                body: JSON.stringify({
                  data: {
                    data_json: JSON.stringify(updatedOrgData),
                    status: "active",
                    plan: planKey,
                    period_end: endIso,
                    updated_at: nowIso,
                  },
                }),
              });
            }
          } catch (e) {
            console.error("Failed to update examiner_organization in Appwrite webhook:", e);
          }

          try {
            const subId = `SUB-${crypto.randomUUID()}`;
            const subDoc = {
              id: subId,
              organizationId: orgId,
              plan: planKey,
              amountUsd: record.amount_usd || (planKey === "term_premium" ? 300 : 150),
              status: "active",
              paymentRef: reference,
              periodStart: nowIso,
              periodEnd: endIso,
              createdAt: nowIso,
            };
            await fetch(`${endpoint}/databases/${databaseId}/collections/examiner_subscriptions/documents`, {
              method: "POST",
              headers,
              body: JSON.stringify({
                documentId: subId,
                data: {
                  organization_id: orgId,
                  plan: planKey,
                  status: "active",
                  payment_ref: reference,
                  period_start: nowIso,
                  period_end: endIso,
                  created_at: nowIso,
                  data_json: JSON.stringify(subDoc),
                },
              }),
            });
          } catch (e) {
            console.error("Failed to create examiner_subscription in Appwrite webhook:", e);
          }
        }
      }
      subscriptionUpdated = true;
    } else if (record.purchase_type === "plan" && record.plan && record.plan !== "none") {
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
      subscriptionUpdated = true;
    }

    // Process 10% Referral Commission for valid referrer
    try {
      const { data: refLink } = await admin
        .from("referrals")
        .select("*")
        .eq("learner_id", record.user_id)
        .maybeSingle();

      if (refLink && refLink.referrer_id) {
        const { data: existingComm } = await admin
          .from("referral_commissions")
          .select("id")
          .eq("payment_reference", reference)
          .maybeSingle();

        if (!existingComm) {
          // Determine actual paid currency & verified transaction amount directly from Paystack event data
          const eventData = body?.data || {};
          const verifiedCurrency = String(eventData?.currency || record?.currency || "GHS").toUpperCase();
          const verifiedAmount = Number(
            eventData?.amount
              ? eventData.amount / 100
              : record?.amount_local || record?.amount_usd || 0
          );

          const commissionAmount = Math.round(verifiedAmount * 0.10 * 100) / 100;

          await admin.from("referral_commissions").insert({
            referrer_id: refLink.referrer_id,
            learner_id: record.user_id,
            payment_reference: reference,
            subscription_plan: record.plan || "subscription",
            qualifying_amount: Math.round(verifiedAmount * 100) / 100,
            commission_rate: 0.10,
            commission_amount: commissionAmount,
            currency: verifiedCurrency,
            status: "AVAILABLE",
            payment_date: new Date().toISOString(),
            settled_at: new Date().toISOString(),
          });

          const { data: refProfile } = await admin
            .from("referrers")
            .select("available_balance, total_earned")
            .eq("id", refLink.referrer_id)
            .maybeSingle();

          if (refProfile) {
            await admin
              .from("referrers")
              .update({
                available_balance: Number(refProfile.available_balance || 0) + commissionAmount,
                total_earned: Number(refProfile.total_earned || 0) + commissionAmount,
              })
              .eq("id", refLink.referrer_id);
          }

          await admin
            .from("referrals")
            .update({ status: "subscribed" })
            .eq("id", refLink.id);
        }
      }
    } catch (refErr) {
      console.error("Error processing referral commission in webhook:", refErr);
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

    await logEvent({
      event_type: type,
      reference,
      signature_valid: true,
      payment_status: "success",
      user_id: record.user_id,
      plan: record.plan,
      amount_local: record.amount_local,
      currency: record.currency,
      subscription_updated: subscriptionUpdated,
      outcome: subscriptionUpdated
        ? `subscription activated on the ${record.plan} plan for 30 days`
        : `one-time purchase confirmed (${record.item_title ?? "resource"})`,
      payload: data,
    });

    return json({ received: true, status: "success" });
  } catch (err) {
    const message = err instanceof Error ? err.message : "unknown error";
    await logEvent({
      event_type: "error",
      signature_valid: false,
      outcome: `handler error: ${message}`,
    });
    return json({ error: message }, 500);
  }
});

