import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const STATUSES = ["pending", "info_requested", "approved", "rejected", "suspended"] as const;
type Status = (typeof STATUSES)[number];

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
    if (!userData.user) return json({ error: "unauthorized" }, 401);

    const admin = createClient(url, service);
    const { data: roles } = await admin
      .from("user_roles")
      .select("role")
      .eq("user_id", userData.user.id)
      .eq("role", "admin");
    if (!roles?.length) return json({ error: "forbidden" }, 403);

    const body = await req.json().catch(() => ({}));
    const userId = String(body.user_id ?? "");
    const status = String(body.status ?? "") as Status;
    const note = body.note ? String(body.note) : null;

    if (!userId) return json({ error: "user_id is required" }, 400);
    if (!STATUSES.includes(status)) return json({ error: "invalid status" }, 400);

    const { data: profile } = await admin
      .from("profiles")
      .select("id, name, status")
      .eq("id", userId)
      .maybeSingle();
    if (!profile) return json({ error: "user not found" }, 404);

    const { error: updateError } = await admin
      .from("profiles")
      .update({ status })
      .eq("id", userId);
    if (updateError) return json({ error: updateError.message }, 400);

    const titles: Record<Status, string> = {
      pending: "Account under review",
      info_requested: "Additional information required",
      approved: "Account approved",
      rejected: "Account not approved",
      suspended: "Account suspended",
    };
    const bodies: Record<Status, string> = {
      pending: "Your account has been returned to review.",
      info_requested: "An administrator needs more information before approving your account.",
      approved: "Your account has been approved. Your dashboard is now open.",
      rejected: "An administrator could not approve your application.",
      suspended: "Your account has been suspended. Contact support for assistance.",
    };

    await admin.from("notifications").insert({
      user_id: userId,
      kind: "system",
      title: titles[status],
      body: note ?? bodies[status],
    });

    await admin.from("audit_log").insert({
      actor_id: userData.user.id,
      action: `set_status_${status}`,
      target: profile.name ?? userId,
      metadata: { user_id: userId, note, previous: profile.status },
    });

    return json({ ok: true, user_id: userId, status });
  } catch (e) {
    console.error(e);
    return json({ error: "unexpected error" }, 500);
  }
});
