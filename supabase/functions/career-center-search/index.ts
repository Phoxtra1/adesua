import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { GatewayError } from "npm:@lovable.dev/ai-gateway@0.4.1";
import { z } from "npm:zod@3.25.76";
import { researchCareer } from "./research.ts";

const requestSchema = z.object({
  mode: z.literal("career_center_search"),
  messages: z.array(z.object({ role: z.literal("user"), content: z.string().trim().min(1).max(300) })).length(1),
  location: z.string().trim().max(80).optional(),
  user_level: z.string().max(80).optional(),
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
    status, headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  try {
    const caller = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    });
    const { data: { user }, error: authError } = await caller.auth.getUser();
    if (authError || !user) return json({ error: "Sign in to search." }, 401);
    const parsed = requestSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: "Invalid career search request.", fields: parsed.error.flatten() }, 400);
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: settings, error: settingsError } = await admin.from("platform_settings").select("dipa_enabled").maybeSingle();
    if (settingsError) throw new Error("Career research settings are temporarily unavailable.");
    if (settings?.dipa_enabled === false) return json({ error: "Dipa is currently disabled by the administrator." }, 403);
    const { data: profile, error: profileError } = await admin.from("profiles").select("level").eq("id", user.id).maybeSingle();
    if (profileError) throw new Error("Your career guidance level is temporarily unavailable.");
    return json(await researchCareer(parsed.data.messages[0].content, profile?.level || "", parsed.data.location || "Ghana"));
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("Career Center AI request failed", error.toJSON());
      const message = error.code === "payment_required"
        ? "Career research is unavailable because the platform's AI credits need replenishing."
        : error.code === "rate_limited"
        ? "Career research is temporarily busy. Please try again shortly."
        : error.code === "permission_denied"
        ? "Career research is unavailable under the platform's current AI access settings."
        : "Career research could not finish. Please try again later.";
      return json({ error: message, request_ids: error.ids }, error.code === "rate_limited" ? 429 : 503);
    }
    return json({ error: error instanceof Error ? error.message : "Career research could not finish. Please try again later." }, 502);
  }
});
