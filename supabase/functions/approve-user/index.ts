import { audit, callerId, hasAdminAccess, json, preflight, readBody, serviceClient } from "../_shared/admin.ts";
import { z } from 'npm:zod@3';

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
    if (!await hasAdminAccess(req, admin)) return json({ error: "Private admin access is unavailable." }, 403);

    const parsed = z.object({ user_id: z.string().min(1).max(100), action: z.enum(['list_users','pending','info_requested','approved','rejected','suspended','update_profile','set_role','delete_user','delete','request_info','request_user_info']).optional(), status: z.enum(STATUSES).optional(), note: z.string().max(10000).nullable().optional(), message: z.string().max(10000).optional(), role: z.enum(['admin','moderator','user']).optional(), grant: z.boolean().optional(), patch: z.record(z.unknown()).optional() }).refine(body => !!body.action || !!body.status).safeParse(await readBody(req));
    if (!parsed.success) return json({ error: 'Invalid account action.' }, 400);
    const body = parsed.data;

    const action = String(body.action ?? "").toLowerCase();
    if (action === "list_users") {
      const { data, error } = await admin.from("profiles").select("*").order("created_at", { ascending: false });
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true, documents: data ?? [], total: data?.length ?? 0 });
    }
    const userId = String(body.user_id ?? "");
    const statusInput = String(body.status ?? "").toLowerCase() as Status;
    const note = body.note ? String(body.note) : body.message ? String(body.message) : null;

    if (!userId) return json({ error: "user_id is required" }, 400);

    // The admin UI may pass either the auth uuid or the human-readable Adesua ID.
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId);
    let profile: { id: string; adesua_id: string | null; name: string | null; status: string } | null = null;

    if (isUuid) {
      const { data } = await admin
        .from("profiles")
        .select("id, adesua_id, name, status")
        .eq("id", userId)
        .maybeSingle();
      profile = data as { id: string; adesua_id: string | null; name: string | null; status: string } | null;
    }
    if (!profile) {
      const { data } = await admin
        .from("profiles")
        .select("id, adesua_id, name, status")
        .eq("adesua_id", userId)
        .maybeSingle();
      profile = data as { id: string; adesua_id: string | null; name: string | null; status: string } | null;
    }

    // Deletion must always succeed from the admin's point of view: if the
    // profile row is already gone we still purge the auth identity below.
    if (!profile && !(action === "delete_user" || action === "delete")) {
      return json({ error: "user not found" }, 404);
    }

    const targetId = profile?.id ?? (isUuid ? userId : "");

    if (action === "update_profile") {
      const patch = (body.patch ?? {}) as Record<string, unknown>;
      // Never let a profile write mutate identity or role-bearing columns.
      delete patch.id;
      delete patch.adesua_id;
      delete patch.recovery_code;
      if (!Object.keys(patch).length) return json({ ok: true, user_id: targetId, unchanged: true });
      const { error } = await admin
        .from("profiles")
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq("id", targetId);
      if (error) return json({ error: error.message }, 400);
      await audit(admin, "update_profile", profile?.name ?? userId, { user_id: targetId, patch }, actor);
      return json({ ok: true, user_id: targetId });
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
          .upsert({ user_id: targetId, role }, { onConflict: "user_id,role" });
        if (error) return json({ error: error.message }, 400);
      } else {
        const { error } = await admin
          .from("user_roles")
          .delete()
          .eq("user_id", targetId)
          .eq("role", role);
        if (error) return json({ error: error.message }, 400);
      }
      await audit(admin, grant ? "grant_role" : "revoke_role", profile?.name ?? userId, { user_id: targetId, role }, actor);
      return json({ ok: true, user_id: targetId, role, granted: grant });
    }

    if (action === "delete_user" || action === "delete") {
      if (!targetId) {
        // Nothing left to remove — treat as already deleted so the UI settles.
        return json({ ok: true, user_id: targetId, deleted: true, already_absent: true });
      }
      // Record server deletion tombstone before removing the account so deleted IDs cannot resurrect.
      if (profile?.adesua_id) {
        const { error: tombErr } = await admin
          .from("account_tombstones")
          .upsert({ adesua_id: profile.adesua_id });
        if (tombErr) return json({ error: tombErr.message }, 500);
      }
      // Remove the auth identity too — the profile row cascades from auth.users.
      const { error: authErr } = await admin.auth.admin.deleteUser(targetId);
      // Always clear the profile row, even when the auth delete succeeded, so a
      // stale row can never keep the learner visible in the approval list.
      const { error: delErr } = await admin.from("profiles").delete().eq("id", targetId);
      if (authErr && delErr) return json({ error: delErr.message }, 400);
      await audit(admin, "delete_user", profile?.name ?? userId, { user_id: targetId }, actor);
      return json({ ok: true, user_id: targetId, deleted: true });
    }

    if (action === "request_info" || action === "request_user_info") {
      const message = note || "Additional information required for verification.";
      const { error: updateError } = await admin
        .from("profiles")
        .update({ status: "info_requested", updated_at: new Date().toISOString() })
        .eq("id", targetId);
      if (updateError) return json({ error: updateError.message }, 400);

      const { data: notif, error: notifErr } = await admin
        .from("notifications")
        .insert({
          user_id: targetId,
          kind: "verification",
          title: "Additional information required",
          body: message,
          needs_response: true,
        })
        .select("id")
        .single();
      if (notifErr) return json({ error: notifErr.message }, 400);

      await audit(admin, "request_info", profile?.name ?? userId, { user_id: targetId, message }, actor);
      return json({ ok: true, user_id: targetId, status: "info_requested", notification_id: notif?.id });
    }

    const newStatus: Status = STATUSES.includes(statusInput)
      ? statusInput
      : STATUSES.includes(action as Status)
      ? (action as Status)
      : "approved";

    const { error: updateError } = await admin
      .from("profiles")
      .update({ status: newStatus, updated_at: new Date().toISOString() })
      .eq("id", targetId);
    if (updateError) return json({ error: updateError.message }, 400);

    const { data: readBackRow, error: readBackErr } = await admin
      .from("profiles")
      .select("status")
      .eq("id", targetId)
      .single();
    if (readBackErr || !readBackRow) {
      return json({ error: readBackErr?.message || "Failed to confirm persisted status" }, 400);
    }
    const persistedStatus = readBackRow.status as Status;

    const { error: notifErr } = await admin.from("notifications").insert({
      user_id: targetId,
      kind: "system",
      title: TITLES[persistedStatus] || TITLES[newStatus],
      body: note ?? BODIES[persistedStatus] ?? BODIES[newStatus],
    });
    if (notifErr) return json({ error: notifErr.message }, 400);

    await audit(
      admin,
      `set_status_${persistedStatus}`,
      profile?.name ?? userId,
      { user_id: targetId, note, previous: profile?.status, persisted_status: persistedStatus },
      actor,
    );

    return json({ ok: true, user_id: targetId, status: persistedStatus });
  } catch (e) {
    console.error(e);
    return json({ error: e instanceof Error ? e.message : "unexpected error" }, 500);
  }
});
