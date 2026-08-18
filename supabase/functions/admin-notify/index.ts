import { audit, callerId, json, preflight, readBody, serviceClient } from "../_shared/admin.ts";

const KINDS = ["system", "verification", "announcement", "reply", "assignment"] as const;

/** Direct messages from the console to one learner, a level cohort, or everyone. */
Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;

  try {
    const admin = serviceClient();
    const actor = await callerId(req);
    const body = await readBody<Record<string, unknown>>(req);

    const action = String(body.action ?? "send").toLowerCase();

    if (action === "mark_read") {
      const id = String(body.notification_id ?? "");
      if (!id) return json({ error: "notification_id is required" }, 400);
      const { error } = await admin.from("notifications").update({ read: true }).eq("id", id);
      if (error) return json({ error: error.message }, 400);
      return json({ ok: true });
    }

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
