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
    const entity = String(body.entity ?? "").toLowerCase(); // "book", "career", "school", "scholarship", "announcement", "settings"
    const operation = String(body.operation ?? "upsert").toLowerCase(); // "upsert", "delete", "update_settings"
    const payload = body.payload ?? body.data ?? {};

    if (!entity) return json({ error: "entity is required" }, 400);

    const tableMap: Record<string, string> = {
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

    const targetTable = tableMap[entity];
    if (!targetTable) return json({ error: "invalid entity type" }, 400);

    if (operation === "delete") {
      const id = String(payload.id ?? body.id ?? "");
      if (!id) return json({ error: "id is required for delete" }, 400);

      const { error: deleteErr } = await admin.from(targetTable).delete().eq("id", id);
      if (deleteErr) return json({ error: deleteErr.message }, 400);

      await admin.from("audit_log").insert({
        action: `delete_${entity}`,
        target: id,
        metadata: { entity, id },
      });

      return json({ ok: true, entity, operation, id });
    }

    if (targetTable === "platform_settings") {
      const { error: settingsErr } = await admin
        .from("platform_settings")
        .update(payload)
        .eq("id", true);

      if (settingsErr) return json({ error: settingsErr.message }, 400);

      return json({ ok: true, entity: "platform_settings", operation: "update" });
    }

    // Default upsert operation
    const { error: upsertErr } = await admin.from(targetTable).upsert(payload);
    if (upsertErr) return json({ error: upsertErr.message }, 400);

    await admin.from("audit_log").insert({
      action: `publish_${entity}`,
      target: payload.title ?? payload.name ?? payload.id ?? "entity",
      metadata: { entity, payload },
    });

    return json({ ok: true, entity, operation: "upsert" });
  } catch (e) {
    console.error(e);
    return json({ error: "unexpected error" }, 500);
  }
});
