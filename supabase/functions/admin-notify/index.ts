import { audit, callerId, hasAdminAccess, json, preflight, readBody, serviceClient } from "../_shared/admin.ts";
import { z } from 'npm:zod@3';

const KINDS = ["system", "verification", "announcement", "reply", "assignment"] as const;

/** Direct messages from the console to one learner, a level cohort, or everyone. */
Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;

  try {
    const admin = serviceClient();
    const actor = await callerId(req);
    const parsed = z.object({ action: z.enum(['send','mark_read']).optional(), notification_id: z.string().uuid().optional(), user_id: z.string().uuid().nullable().optional(), audience: z.string().max(100).optional(), title: z.string().max(300).optional(), body: z.string().max(10000).optional(), message: z.string().max(10000).optional(), kind: z.enum(KINDS).optional(), needs_response: z.boolean().optional() }).safeParse(await readBody(req));
    if (!parsed.success) return json({ error: 'Invalid message request.' }, 400);
    const body = parsed.data;
    const privateAccess = await hasAdminAccess(req, admin);

    const action = String(body.action ?? "send").toLowerCase();

    if (action === "mark_read") {
      const id = String(body.notification_id ?? "");
      if (!id) return json({ error: "notification_id is required" }, 400);
      if (!privateAccess) {
        if (!actor) return json({ error: 'Private access is unavailable.' }, 403);
        const { data } = await admin.from('notifications').select('user_id').eq('id', id).maybeSingle();
        if (data?.user_id !== actor) return json({ error: 'Private access is unavailable.' }, 403);
      }
      const { error } = await admin.from("notifications").update({ read: true }).eq("id", id);
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }

    if (!privateAccess) return json({ error: 'Private admin access is unavailable.' }, 403);
    const title = String(body.title ?? "").trim();
    const message = String(body.body ?? body.message ?? "").trim();
    const kindInput = String(body.kind ?? "system");
    const kind = (KINDS as readonly string[]).includes(kindInput) ? kindInput : "system";
    const needsResponse = Boolean(body.needs_response);

    if (!title || !message) return json({ error: "title and body are required" }, 400);

    const userId = body.user_id ? String(body.user_id) : null;
    const audience = String(body.audience ?? (userId ? "user" : "all"));

    let recipients: string[] = [];
    if (userId) {
      recipients = [userId];
    } else {
      let query = admin.from("profiles").select("id").eq("status", "approved");
      if (audience && audience !== "all") query = query.eq("level", audience);
      const { data, error } = await query;
      if (error) return json({ error: error.message }, 400);
      recipients = (data ?? []).map((r: { id: string }) => r.id);
    }

    if (!recipients.length) return json({ ok: true, delivered: 0 });

    // A direct message to a learner is the single verification request flow:
    // keep the account blocked, surface the message on /pending, and allow a
    // response with supporting documents. Broadcast alerts do not change status.
    if (userId && kind === "verification" && needsResponse) {
      const { error: statusErr } = await admin
        .from("profiles")
        .update({ status: "info_requested", updated_at: new Date().toISOString() })
        .eq("id", userId)
        .neq("status", "approved");
      if (statusErr) return json({ error: statusErr.message }, 400);
    }

    const { error: insertErr } = await admin.from("notifications").insert(
      recipients.map((id) => ({
        user_id: id,
        kind,
        title,
        body: message,
        needs_response: needsResponse,
      })),
    );
    if (insertErr) return json({ error: insertErr.message }, 400);

    await audit(admin, "send_message", title, { audience, delivered: recipients.length }, actor);
    return json({ ok: true, delivered: recipients.length });
  } catch (e) {
    console.error(e);
    return json({ error: e instanceof Error ? e.message : "unexpected error" }, 500);
  }
});
