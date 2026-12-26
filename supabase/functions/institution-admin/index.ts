import { audit, callerId, hasAdminAccess, json, preflight, readBody, serviceClient } from "../_shared/admin.ts";

/**
 * Platform-side institution operations for the /admin console.
 *
 * The console runs without a learner session, so privileged institution work
 * (approvals, licensing, member directory) is executed here with the service
 * role key, which never reaches the browser.
 */
const STATUSES = new Set(["pending", "approved", "suspended", "rejected"]);
const PLANS = new Set(["none", "basic", "growth", "pro"]);

Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;

  try {
    const admin = serviceClient();
    if (!await hasAdminAccess(req, admin)) return json({ error: "Private admin access is unavailable." }, 403);
    const actor = await callerId(req);
    const body = await readBody<Record<string, unknown>>(req);
    const action = String(body.action ?? "list").toLowerCase();

    if (action === "list") {
      const { data: institutions, error } = await admin
        .from("institutions")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) return json({ error: error.message }, 400);

      const { data: members } = await admin
        .from("institution_members")
        .select("institution_id, role, status");

      const rows = (institutions ?? []).map((inst) => {
        const mine = (members ?? []).filter((m) => m.institution_id === inst.id);
        const learners = mine.filter((m) => m.role === "institution_learner").length;
        const expired = inst.license_expires_at ? new Date(inst.license_expires_at) < new Date() : false;
        return {
          ...inst,
          seats_used: learners,
          seats_remaining: inst.license_seats > 0 ? Math.max(inst.license_seats - learners, 0) : null,
          unlimited: inst.license_seats === 0,
          expired,
          admins: mine.filter((m) => m.role === "institution_admin").length,
          staff: mine.filter((m) => m.role === "institution_staff").length,
          learners,
          license_active: inst.status === "approved" && !expired &&
            (inst.license_seats === 0 || learners < inst.license_seats),
        };
      });

      return json({ ok: true, institutions: rows });
    }

    const institutionId = String(body.institution_id ?? "");
    if (!institutionId) return json({ error: "institution_id is required" }, 400);

    if (action === "members") {
      const { data, error } = await admin
        .from("institution_members")
        .select("*, profiles:profiles(name, email, adesua_id, status)")
        .eq("institution_id", institutionId);
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true, members: data ?? [] });
    }

    if (action === "delete") {
      const { data: inst } = await admin.from("institutions").select("name").eq("id", institutionId).maybeSingle();
      await admin.from("institution_members").delete().eq("institution_id", institutionId);
      await admin.from("institutions").delete().eq("id", institutionId);
      await audit(admin, "delete_institution", inst?.name ?? institutionId, { institution_id: institutionId }, actor);
      return json({ ok: true, deleted: true });
    }

    if (action === "set_license" || action === "set_status") {
      const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };

      if (body.status !== undefined && body.status !== null) {
        const status = String(body.status);
        if (!STATUSES.has(status)) return json({ error: "invalid status" }, 400);
        patch.status = status;
      }
      if (body.plan !== undefined && body.plan !== null) {
        const plan = String(body.plan);
        if (!PLANS.has(plan)) return json({ error: "invalid plan" }, 400);
        patch.plan = plan;
      }
      if (body.seats !== undefined && body.seats !== null) {
        const seats = Number(body.seats);
        if (!Number.isInteger(seats) || seats < 0) return json({ error: "seats must be a whole number (0 = unlimited)" }, 400);
        patch.license_seats = seats;
      }
      if (body.expires_at !== undefined) {
        patch.license_expires_at = body.expires_at ? String(body.expires_at) : null;
      }

      const { data, error } = await admin
        .from("institutions")
        .update(patch)
        .eq("id", institutionId)
        .select()
        .maybeSingle();
      if (error) return json({ error: error.message }, 400);
      if (!data) return json({ error: "institution not found" }, 404);

      // Notify the institution administrators of the change.
      const { data: admins } = await admin
        .from("institution_members")
        .select("user_id")
        .eq("institution_id", institutionId)
        .eq("role", "institution_admin");

      if (patch.status) {
        if (data.created_by) {
          await admin.from("profiles").update({ status: patch.status }).eq("id", data.created_by);
        }
        if (admins?.length) {
          await admin.from("profiles").update({ status: patch.status }).in("id", admins.map((a) => a.user_id));
        }
      }

      const title = patch.status
        ? `Institution ${String(patch.status)}`
        : "Institution licence updated";
      const bodyText = patch.status
        ? `${data.name} is now ${String(patch.status)} on Adesua.`
        : `Your licence was updated: plan ${data.plan}, ${data.license_seats === 0 ? "unlimited" : data.license_seats} learner seats.`;

      if (admins?.length) {
        await admin.from("notifications").insert(
          admins.map((a) => ({
            user_id: a.user_id,
            kind: "system",
            title,
            body: bodyText,
          })),
        );
      }

      await audit(admin, "institution_license", data.name, { institution_id: institutionId, ...patch }, actor);
      return json({ ok: true, institution: data });
    }

    return json({ error: "invalid action" }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: e instanceof Error ? e.message : "unexpected error" }, 500);
  }
});
