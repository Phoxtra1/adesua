import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { validPrivateSession } from './private-admin.ts';

export { corsHeaders };

/**
 * Service-role client. Lives ONLY inside the edge runtime — the key is read from
 * the function environment and is never returned to, or usable by, the browser.
 */
export function serviceClient(): SupabaseClient {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Access-Control-Allow-Headers": `${corsHeaders['Access-Control-Allow-Headers'] || 'authorization, apikey, content-type, x-client-info'}, x-admin-session`, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

export function preflight(req: Request) {
  if (req.method === "OPTIONS") return new Response("ok", { headers: { ...corsHeaders, 'Access-Control-Allow-Headers': `${corsHeaders['Access-Control-Allow-Headers'] || 'authorization, apikey, content-type, x-client-info'}, x-admin-session` } });
  return null;
}

export async function readBody<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    return {} as T;
  }
}

/** Resolves the calling auth user id when a learner/admin session is present (optional). */
export async function callerId(req: Request): Promise<string | null> {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return null;
  const anon = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } }, auth: { persistSession: false } },
  );
  const { data } = await anon.auth.getUser();
  return data.user?.id ?? null;
}

export async function audit(
  admin: SupabaseClient,
  action: string,
  target: string,
  metadata: Record<string, unknown> = {},
  actorId: string | null = null,
) {
  await admin.from("audit_log").insert({
    actor_id: actorId,
    action,
    target,
    metadata,
  });
}

/** Both personal accounts and private owner links are verified server-side. */
export async function hasAdminAccess(req: Request, admin: SupabaseClient): Promise<boolean> {
  if (await validPrivateSession(admin, req.headers.get('x-admin-session'), Deno.env.get('ADMIN_LINK_KEY'))) return true;
  const authorization = req.headers.get('Authorization');
  if (!authorization || !await callerId(req)) return false;
  const caller = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authorization } }, auth: { persistSession: false },
  });
  const { data, error } = await caller.rpc('is_admin');
  return !error && data === true;
}
