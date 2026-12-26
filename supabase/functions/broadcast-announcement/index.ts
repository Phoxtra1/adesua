import { audit, callerId, hasAdminAccess, json, preflight, readBody, serviceClient } from "../_shared/admin.ts";

Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;

  try {
    const admin = serviceClient();
    if (!await hasAdminAccess(req, admin)) return json({ error: "Private admin access is unavailable." }, 403);
    const actor = await callerId(req);
    const body = await readBody<Record<string, unknown>>(req);

    const announcementId = String(body.announcement_id ?? "");
    if (!announcementId) return json({ error: "announcement_id is required" }, 400);

    const { data: ann } = await admin
      .from("announcements")
      .select("*")
      .eq("id", announcementId)
      .maybeSingle();
    if (!ann) return json({ error: "announcement not found" }, 404);
    if (ann.status !== "published") return json({ error: "announcement is not published" }, 400);

    let query = admin.from("profiles").select("id").eq("status", "approved");
    if (ann.audience && ann.audience !== "all") query = query.eq("level", ann.audience);
    const { data: recipients, error } = await query;
    if (error) return json({ error: error.message }, 400);

    const rows = (recipients ?? []).map((r: { id: string }) => ({
      user_id: r.id,
      kind: "announcement",
      title: ann.title,
      body: ann.body,
    }));
    if (rows.length) {
      const { error: insertErr } = await admin.from("notifications").insert(rows);
      if (insertErr) return json({ error: insertErr.message }, 400);
    }

    await audit(admin, "broadcast_announcement", ann.title, { delivered: rows.length }, actor);
    return json({ ok: true, delivered: rows.length });
  } catch (e) {
    console.error(e);
    return json({ error: e instanceof Error ? e.message : "unexpected error" }, 500);
  }
});
