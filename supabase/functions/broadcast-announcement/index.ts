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
    const announcementId = String(body.announcement_id ?? "");
    if (!announcementId) return json({ error: "announcement_id is required" }, 400);

    const { data: ann } = await admin
      .from("announcements")
      .select("*")
      .eq("id", announcementId)
      .maybeSingle();
    if (!ann) return json({ error: "announcement not found" }, 404);
    if (ann.status !== "published") return json({ error: "not published" }, 400);

    let query = admin.from("profiles").select("id").eq("status", "approved");
    if (ann.audience !== "all") query = query.eq("level", ann.audience);
    const { data: recipients } = await query;

    const rows = (recipients ?? []).map((r: { id: string }) => ({
      user_id: r.id,
      kind: "announcement",
      title: ann.title,
      body: ann.body,
    }));
    if (rows.length) await admin.from("notifications").insert(rows);

    await admin.from("audit_log").insert({
      actor_id: userData.user.id,
      action: "broadcast_announcement",
      target: ann.title,
      metadata: { delivered: rows.length },
    });

    return json({ delivered: rows.length });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "unknown error" }, 500);
  }
});
