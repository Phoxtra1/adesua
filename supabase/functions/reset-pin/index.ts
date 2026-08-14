import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(url, service);

    const body = await req.json().catch(() => ({}));
    const recoveryCode = String(body.recovery_code ?? "").trim().toUpperCase();
    const adesuaId = String(body.adesua_id ?? "").trim().toUpperCase();
    const newPin = String(body.new_pin ?? "").trim();

    if (!/^RC-[A-Z0-9]{3}-[A-Z0-9]{4}$/.test(recoveryCode)) {
      return json({ error: "Enter a valid Recovery ID (RC-XXX-XXXX)." }, 400);
    }
    if (!/^\d{6}$/.test(newPin)) {
      return json({ error: "New PIN must be exactly 6 numeric digits." }, 400);
    }

    let query = admin
      .from("profiles")
      .select("id, adesua_id, email")
      .eq("recovery_code", recoveryCode);
    if (adesuaId) query = query.eq("adesua_id", adesuaId);

    const { data: profile } = await query.maybeSingle();
    if (!profile) {
      // Do not disclose whether the code exists.
      return json({ error: "Recovery details did not match any account." }, 400);
    }

    const { error } = await admin.auth.admin.updateUserById(profile.id, {
      password: `PIN_${newPin}`,
    });
    if (error) return json({ error: "Could not reset the PIN. Try again." }, 400);

    await admin.from("notifications").insert({
      user_id: profile.id,
      kind: "system",
      title: "PIN reset",
      body: "Your 6-digit PIN was reset using your Recovery ID. If this was not you, contact support immediately.",
    });

    await admin.from("audit_log").insert({
      action: "pin_reset",
      target: profile.adesua_id ?? profile.id,
      metadata: { user_id: profile.id },
    });

    return json({ ok: true, adesua_id: profile.adesua_id });
  } catch (e) {
    console.error(e);
    return json({ error: "unexpected error" }, 500);
  }
});
