import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const PLANS = ["none", "basic", "growth", "pro"] as const;
type Plan = (typeof PLANS)[number];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader) return json({ error: "unauthorized" }, 401);

    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const caller = createClient(url, anon, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData } = await caller.auth.getUser();
    const user = userData.user;
    if (!user) return json({ error: "unauthorized" }, 401);

    const body = await req.json().catch(() => ({}));
    const plan = String(body.plan ?? "") as Plan;
    if (!PLANS.includes(plan)) return json({ error: "invalid plan" }, 400);

    const admin = createClient(url, service);

    // Platform settings, including Test Mode, are maintained in the legacy
    // settings project. Read the canonical record rather than the unrelated
    // primary-project table so test-plan activation follows the admin switch.
    const legacySettingsClient = createClient(
      Deno.env.get("LEGACY_SUPABASE_URL")?.trim() || "https://oktygrjgcipplasmxxzp.supabase.co",
      Deno.env.get("LEGACY_SUPABASE_PUBLISHABLE_KEY")?.trim() || "sb_publishable_jFz8rlTjjtuh8d20WUeewQ_DEytoju_",
      { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
    );
    const { data: settings, error: settingsError } = await legacySettingsClient
      .from("platform_settings")
      .select("test_mode, payments_enabled")
      .eq("id", true)
      .maybeSingle();
    if (settingsError) {
      console.error("subscription-manage: canonical platform settings could not be verified.", settingsError);
      return json({ error: "Platform Test Mode could not be verified. Please try again shortly." }, 503);
    }

    // Payments are prepared but not activated: a plan change is only granted
    // directly while the canonical Test Mode setting is on, or downgrades to "none".
    const allowed = plan === "none" || settings?.test_mode === true;
    if (!allowed) {
      return json(
        {
          error: "payment_required",
          message:
            "Checkout is not activated yet. Enable Test Mode to preview paid tiers.",
          payments_enabled: !!settings?.payments_enabled,
        },
        402,
      );
    }

    const periodEnd =
      plan === "none"
        ? null
        : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

    const { data: existing } = await admin
      .from("subscriptions")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    const record = {
      user_id: user.id,
      plan,
      status: plan === "none" ? "inactive" : "active",
      provider: settings?.test_mode ? "test_mode" : null,
      period_start: plan === "none" ? null : new Date().toISOString(),
      period_end: periodEnd,
      seats: 1,
    };

    if (existing) {
      await admin.from("subscriptions").update(record).eq("id", existing.id);
    } else {
      await admin.from("subscriptions").insert(record);
    }

    await admin.from("profiles").update({ plan }).eq("id", user.id);
    await admin.from("notifications").insert({
      user_id: user.id,
      kind: "system",
      title: plan === "none" ? "Subscription cancelled" : "Subscription updated",
      body:
        plan === "none"
          ? "Your Adesua plan has been set back to the free tier."
          : `Your Adesua plan is now ${plan}.`,
    });
    await admin.from("audit_log").insert({
      actor_id: user.id,
      action: "subscription_change",
      target: user.id,
      metadata: { plan },
    });

    return json({ plan, status: record.status, period_end: periodEnd });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "unknown error" }, 500);
  }
});
