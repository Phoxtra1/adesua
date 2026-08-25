import { audit, callerId, json, preflight, readBody, serviceClient } from "../_shared/admin.ts";

const STATUSES = ["pending", "info_requested", "approved", "rejected", "suspended"] as const;
type Status = (typeof STATUSES)[number];

const TITLES: Record<Status, string> = {
  pending: "Account under review",
  info_requested: "Additional information required",
  approved: "Account approved",
  rejected: "Account not approved",
  suspended: "Account suspended",
};
const BODIES: Record<Status, string> = {
  pending: "Your account has been returned to review.",
  info_requested: "An administrator needs more information before approving your account.",
  approved: "Your account has been approved. Your dashboard is now open.",
  rejected: "An administrator could not approve your application.",
  suspended: "Your account has been suspended. Contact support for assistance.",
};

Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;

  try {
    const admin = serviceClient();
    const actor = await callerId(req);
    const body = await readBody<Record<string, unknown>>(req);

    const action = String(body.action ?? "").toLowerCase();
    const userId = String(body.user_id ?? "");
    const statusInput = String(body.status ?? "").toLowerCase() as Status;
    const note = body.note ? String(body.note) : body.message ? String(body.message) : null;

    if (!userId) return json({ error: "user_id is required" }, 400);

    const { data: profile } = await admin
      .from("profiles")
      .select("id, name, status")
      .eq("id", userId)
      .maybeSingle();

    if (!profile) return json({ error: "user not found" }, 404);

    if (action === "update_profile") {
      const patch = (body.patch ?? {}) as Record<string, unknown>;
      // Never let a profile write mutate identity or role-bearing columns.
      delete patch.id;
      delete patch.adesua_id;
      delete patch.recovery_code;
      if (!Object.keys(patch).length) return json({ ok: true, user_id: userId, unchanged: true });
      const { error } = await admin
        .from("profiles")
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq("id", userId);
      if (error) return json({ error: error.message }, 400);
      await audit(admin, "update_profile", profile.name ?? userId, { user_id: userId, patch }, actor);
      return json({ ok: true, user_id: userId });
    }

    if (action === "set_role") {
      const role = String(body.role ?? "");
      if (!["admin", "moderator", "user"].includes(role)) {
        return json({ error: "invalid role" }, 400);
      }
      const grant = body.grant !== false;
      if (grant) {
        const { error } = await admin
          .from("user_roles")
          .upsert({ user_id: userId, role }, { onConflict: "user_id,role" });
        if (error) return json({ error: error.message }, 400);
      } else {
        const { error } = await admin
          .from("user_roles")
          .delete()
          .eq("user_id", userId)
          .eq("role", role);
        if (error) return json({ error: error.message }, 400);
      }
      await audit(admin, grant ? "grant_role" : "revoke_role", profile.name ?? userId, { user_id: userId, role }, actor);
      return json({ ok: true, user_id: userId, role, granted: grant });
    }

    if (action === "delete_user" || action === "delete") {
      // Remove the auth identity too — the profile row cascades from auth.users.
      const { error: authErr } = await admin.auth.admin.deleteUser(userId);
      if (authErr) {
        const { error: delErr } = await admin.from("profiles").delete().eq("id", userId);
        if (delErr) return json({ error: delErr.message }, 400);
      }
      await audit(admin, "delete_user", profile.name ?? userId, { user_id: userId }, actor);
      return json({ ok: true, user_id: userId, deleted: true });
    }

    if (action === "request_info" || action === "request_user_info") {
      const message = note || "Additional information required for verification.";
      const { error: updateError } = await admin
        .from("profiles")
        .update({ status: "info_requested", updated_at: new Date().toISOString() })
        .eq("id", userId);
      if (updateError) return json({ error: updateError.message }, 400);

      const { data: notif, error: notifErr } = await admin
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
      if (notifErr) return json({ error: notifErr.message }, 400);

      await audit(admin, "request_info", profile.name ?? userId, { user_id: userId, message }, actor);
      return json({ ok: true, user_id: userId, status: "info_requested", notification_id: notif?.id });
    }

    const newStatus: Status = STATUSES.includes(statusInput)
      ? statusInput
      : STATUSES.includes(action as Status)
      ? (action as Status)
      : "approved";

    const { error: updateError } = await admin
      .from("profiles")
      .update({ status: newStatus, updated_at: new Date().toISOString() })
      .eq("id", userId);
    if (updateError) return json({ error: updateError.message }, 400);

    const { data: readBackRow, error: readBackErr } = await admin
      .from("profiles")
      .select("status")
      .eq("id", userId)
      .single();
    if (readBackErr || !readBackRow) {
      return json({ error: readBackErr?.message || "Failed to confirm persisted status" }, 400);
    }
    const persistedStatus = readBackRow.status as Status;

    const { error: notifErr } = await admin.from("notifications").insert({
      user_id: userId,
      kind: "system",
      title: TITLES[persistedStatus] || TITLES[newStatus],
      body: note ?? BODIES[persistedStatus] ?? BODIES[newStatus],
    });
    if (notifErr) return json({ error: notifErr.message }, 400);

    await audit(
      admin,
      `set_status_${persistedStatus}`,
      profile.name ?? userId,
      { user_id: userId, note, previous: profile.status, persisted_status: persistedStatus },
      actor,
    );

    return json({ ok: true, user_id: userId, status: persistedStatus });
  } catch (e) {
    console.error(e);
    return json({ error: e instanceof Error ? e.message : "unexpected error" }, 500);
  }
});
