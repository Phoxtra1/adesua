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
    const url = Deno.env.get("SUPABASE_URL")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(url, service);

    const body = await req.json().catch(() => ({}));
    const action = String(body.action ?? "").toLowerCase();
    const userId = String(body.user_id ?? "");
    const statusInput = String(body.status ?? "").toLowerCase() as Status;
    const note = body.note ? String(body.note) : (body.message ? String(body.message) : null);

    if (!userId) return json({ error: "user_id is required" }, 400);

    const { data: profile } = await admin
      .from("profiles")
      .select("id, name, status")
      .eq("id", userId)
      .maybeSingle();

    if (!profile) return json({ error: "user not found" }, 404);

    if (action === "delete_user" || action === "delete") {
      const { error: deleteError } = await admin.from("profiles").delete().eq("id", userId);
      if (deleteError) return json({ error: deleteError.message }, 400);

      await admin.from("audit_log").insert({
        action: "delete_user",
        target: profile.name ?? userId,
        metadata: { user_id: userId },
      });

      return json({ ok: true, user_id: userId, deleted: true });
    }

    if (action === "request_info" || action === "request_user_info") {
      const message = note || "Additional information required for verification.";
      const { error: updateError } = await admin
        .from("profiles")
        .update({ status: "info_requested" })
        .eq("id", userId);

      if (updateError) return json({ error: updateError.message }, 400);

      const { data: notifData } = await admin
        .from("notifications")
        .insert({
          user_id: userId,
          kind: "verification",
          title: "Additional information required",
          body: message,
          needs_response: true,
        })
        .select("id")
        .single();

      await admin.from("audit_log").insert({
        action: "request_info",
        target: profile.name ?? userId,
        metadata: { user_id: userId, message },
      });

      return json({ ok: true, user_id: userId, status: "info_requested", notification_id: notifData?.id });
    }

    // Standard status updates (approved, rejected, suspended, pending)
    const newStatus: Status = STATUSES.includes(statusInput)
      ? statusInput
      : STATUSES.includes(action as Status)
      ? (action as Status)
      : "approved";

    const { error: updateError } = await admin
      .from("profiles")
      .update({ status: newStatus })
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
      title: titles[newStatus],
      body: note ?? bodies[newStatus],
    });

    await admin.from("audit_log").insert({
      action: `set_status_${newStatus}`,
      target: profile.name ?? userId,
      metadata: { user_id: userId, note, previous: profile.status },
    });

    return json({ ok: true, user_id: userId, status: newStatus });
  } catch (e) {
    console.error(e);
    return json({ error: "unexpected error" }, 500);
  }
});
