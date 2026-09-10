import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";

/**
 * One-shot data mover: copies rows from the legacy Postgres tables into the
 * self-hosted Appwrite collections. Idempotent — re-running upserts by id.
 */

const ENDPOINT = Deno.env.get("APPWRITE_ENDPOINT") ?? "https://cloud.phoxtra.com/v1";
const PROJECT = Deno.env.get("APPWRITE_PROJECT_ID") ?? "adesua";
const DATABASE = Deno.env.get("APPWRITE_DATABASE_ID") ?? "adesua-db";
const API_KEY = Deno.env.get("APPWRITE_API_KEY") ?? "";

const MAP: Record<string, string> = {
  profiles: "profiles",
  user_roles: "user_roles",
  books: "books",
  careers: "careers",
  schools: "schools",
  institutions: "institutions",
  scholarships: "scholarships",
  opportunities: "opportunities",
  announcements: "announcements",
  notifications: "notifications",
  progress: "progress",
  assessments: "assessments",
  saved_items: "saved_items",
  subscriptions: "subscriptions",
  platform_settings: "platform_settings",
};

function awHeaders() {
  return {
    "Content-Type": "application/json",
    "X-Appwrite-Project": PROJECT,
    "X-Appwrite-Key": API_KEY,
  };
}

async function aw(path: string, init: RequestInit = {}) {
  const res = await fetch(`${ENDPOINT}${path}`, { ...init, headers: { ...awHeaders(), ...(init.headers ?? {}) } });
  const text = await res.text();
  let payload: unknown = null;
  try { payload = text ? JSON.parse(text) : null; } catch { payload = null; }
  return { ok: res.ok, status: res.status, payload: payload as any, message: (payload as any)?.message ?? text };
}

async function attributeKeys(collection: string): Promise<Set<string>> {
  const res = await aw(`/databases/${DATABASE}/collections/${collection}/attributes`);
  const keys = new Set<string>();
  for (const a of res.payload?.attributes ?? []) keys.add(a.key);
  return keys;
}

function shape(row: Record<string, unknown>, keys: Set<string>) {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    if (k === "id" || v === undefined) continue;
    if (v !== null && typeof v === "object") {
      if (keys.has(`${k}_json`)) out[`${k}_json`] = JSON.stringify(v);
      continue;
    }
    if (keys.has(k)) out[k] = v;
  }
  return out;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (!API_KEY) {
    return new Response(JSON.stringify({ error: "Appwrite key missing" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }

  const body = await req.json().catch(() => ({}));
  const only: string[] = Array.isArray(body.tables) ? body.tables : Object.keys(MAP);

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

  const report: Record<string, unknown> = {};

  for (const table of only) {
    const collection = MAP[table];
    if (!collection) continue;
    const { data, error } = await db.from(table).select("*").limit(5000);
    if (error) { report[table] = { error: error.message }; continue; }

    const keys = await attributeKeys(collection);
    let created = 0, updated = 0, failed = 0;
    const errors: string[] = [];

    for (const row of data ?? []) {
      const id = String((row as any).id ?? crypto.randomUUID());
      const payload = shape(row as Record<string, unknown>, keys);
      const patch = await aw(`/databases/${DATABASE}/collections/${collection}/documents/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ data: payload }),
      });
      if (patch.ok) { updated++; continue; }
      const post = await aw(`/databases/${DATABASE}/collections/${collection}/documents`, {
        method: "POST",
        body: JSON.stringify({ documentId: id, data: payload }),
      });
      if (post.ok) created++;
      else { failed++; if (errors.length < 3) errors.push(String(post.message).slice(0, 200)); }
    }

    report[table] = { rows: data?.length ?? 0, created, updated, failed, errors };
  }

  return new Response(JSON.stringify({ ok: true, report }, null, 2), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
