import { audit, callerId, json, preflight, readBody, serviceClient } from "../_shared/admin.ts";

const TABLES: Record<string, string> = {
  book: "books",
  books: "books",
  career: "careers",
  careers: "careers",
  school: "schools",
  schools: "schools",
  institution: "schools",
  institutions: "schools",
  scholarship: "scholarships",
  scholarships: "scholarships",
  announcement: "announcements",
  announcements: "announcements",
  settings: "platform_settings",
  platform_settings: "platform_settings",
};

/** Tables where "published" is a boolean rather than a status enum. */
const BOOLEAN_PUBLISH = new Set(["careers", "schools", "scholarships"]);

Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;

  try {
    const admin = serviceClient();
    const actor = await callerId(req);
    const body = await readBody<Record<string, unknown>>(req);

    const entity = String(body.entity ?? "").toLowerCase();
    const operation = String(body.operation ?? "upsert").toLowerCase();
    const payload = { ...((body.payload ?? body.data ?? {}) as Record<string, unknown>) };

    if (!entity) return json({ error: "entity is required" }, 400);
    const table = TABLES[entity];
    if (!table) return json({ error: "invalid entity type" }, 400);

    if (operation === "delete") {
      const id = String(payload.id ?? body.id ?? "");
      if (!id) return json({ error: "id is required for delete" }, 400);
      const { error } = await admin.from(table).delete().eq("id", id);
      if (error) return json({ error: error.message }, 400);
      await audit(admin, `delete_${entity}`, id, { entity, id }, actor);
      return json({ ok: true, entity, operation, id });
    }

    if (table === "platform_settings") {
      let { error } = await admin.from("platform_settings").update(payload).eq("id", true);
      if (error && error.message && (error.message.includes("column") || error.message.includes("schema cache"))) {
        const sanitized = { ...payload };
        delete sanitized.demo_video_url;
        delete sanitized.demo_video_enabled;
        delete sanitized.demo_video_provider;
        delete sanitized.demo_video_title;
        if (Object.keys(sanitized).length > 0) {
          const retryRes = await admin.from("platform_settings").update(sanitized).eq("id", true);
          if (!retryRes.error) error = null;
        } else {
          error = null;
        }
      }
      if (error) return json({ error: error.message }, 400);
      await audit(admin, "update_settings", "platform_settings", payload, actor);
      return json({ ok: true, entity: "platform_settings", operation: "update" });
    }

    // Draft vs production publish are explicit, separate states.
    if (operation === "publish" || operation === "unpublish") {
      const id = String(payload.id ?? body.id ?? "");
      if (!id) return json({ error: "id is required" }, 400);
      const publish = operation === "publish";
      const patch = BOOLEAN_PUBLISH.has(table)
        ? { published: publish }
        : { status: publish ? "published" : "draft" };
      const { error } = await admin.from(table).update(patch).eq("id", id);
      if (error) return json({ error: error.message }, 400);
      await audit(admin, `${operation}_${entity}`, id, { entity, id }, actor);
      return json({ ok: true, entity, operation, id });
    }

    // Draft save / upsert — never silently promotes anything to production.
    if (operation === "draft") {
      if (BOOLEAN_PUBLISH.has(table)) payload.published = false;
      else if (table !== "announcements") payload.status = "draft";
      else payload.status = "draft";
    }

    if (table === "books") {
      delete payload.raw;
      const lessons = Array.isArray(payload.lessons) ? payload.lessons : [];
      if (payload.kind === "adesua" && lessons.length === 0) {
        return json({ error: "At least one complete lesson is required before publishing." }, 400);
      }
    }

    let { data, error } = await admin.from(table).upsert(payload).select("id").maybeSingle();

    // Fallback: If remote DB schema cache is missing newly added metadata columns, strip them and retry upsert
    if (error && error.message && (error.message.includes("schema cache") || error.message.includes("column"))) {
      const sanitized = { ...payload };
      delete sanitized.raw;
      delete sanitized.lesson_source;
      delete sanitized.source_sections;
      delete sanitized.manifest;
      delete sanitized.custom_apply_solve;
      delete sanitized.custom_reflection;
      delete sanitized.custom_leadership_scenario;

      const retryRes = await admin.from(table).upsert(sanitized).select("id").maybeSingle();
      if (!retryRes.error) {
        error = null;
        data = retryRes.data;
      }
    }

    if (error) return json({ error: error.message }, 400);

    const published = BOOLEAN_PUBLISH.has(table)
      ? payload.published === true
      : payload.status === "published";

    await audit(
      admin,
      published ? `publish_${entity}` : `save_${entity}`,
      String(payload.title ?? payload.name ?? payload.id ?? entity),
      { entity, id: data?.id ?? payload.id ?? null, published },
      actor,
    );

    return json({ ok: true, entity, operation: operation === "draft" ? "draft" : "upsert", id: data?.id ?? payload.id ?? null, published });
  } catch (e) {
    console.error(e);
    return json({ error: e instanceof Error ? e.message : "unexpected error" }, 500);
  }
});
