// Hands Adesua emails to the central Amineva ComsSystem (Appwrite project "amineva",
// function "coms-system"). Brevo lives inside ComsSystem only.
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const ENDPOINT = (Deno.env.get("APPWRITE_ENDPOINT") || "https://cloud.phoxtra.com/v1").replace(/\/$/, "");
const PROJECT = "amineva";
const FUNCTION_ID = "coms-system";
const SENDER = "noreply@amineva.com";

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const isEmail = (v: unknown) => typeof v === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length <= 254;
const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const key = Deno.env.get("AMINEVA_COMS_API_KEY");
  if (!key) return json({ ok: false, status: "failed", error: "ComsSystem key is not configured." }, 500);

  let body: any;
  try { body = await req.json(); } catch { return json({ ok: false, status: "failed", error: "Invalid JSON" }, 400); }

  const to = body?.recipient?.email;
  if (!isEmail(to)) return json({ ok: false, status: "failed", error: "A valid recipient email is required." }, 400);
  const subject = str(body?.subject, 200).trim();
  if (!subject) return json({ ok: false, status: "failed", error: "Subject is required." }, 400);
  const link = str(body?.variables?.access_link, 2000);
  if (link && !/^https?:\/\//i.test(link)) return json({ ok: false, status: "failed", error: "Link must start with http(s)://" }, 400);

  const name = str(body?.recipient?.name, 120);
  const message = str(body?.message || body?.body_text, 5000);
  const html = str(body?.body_html, 20000);

  // ComsSystem payload: generic fields + the original Adesua contract fields.
  const comsPayload = {
    app_id: "adesua",
    channel: "email",
    from: SENDER,
    to,
    to_name: name,
    subject,
    message,
    html,
    link,
    recipient: { email: to, name },
    variables: body?.variables ?? {},
    metadata: body?.metadata ?? {},
  };

  try {
    const res = await fetch(`${ENDPOINT}/functions/${FUNCTION_ID}/executions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Appwrite-Project": PROJECT, "X-Appwrite-Key": key },
      body: JSON.stringify({ body: JSON.stringify(comsPayload), async: false, method: "POST", path: "/" }),
    });
    const text = await res.text();
    if (!res.ok) {
      console.error(`ComsSystem execution failed [${res.status}]: ${text}`);
      return json({ ok: false, status: "failed", error: `ComsSystem error (${res.status}): ${text.slice(0, 300)}` }, 200);
    }
    const exec = JSON.parse(text);
    let out: any = null;
    try { out = exec.responseBody ? JSON.parse(exec.responseBody) : null; } catch { out = { raw: exec.responseBody }; }
    const code = Number(exec.responseStatusCode || 0);
    const failed = exec.status !== "completed" || code >= 400 || out?.ok === false || out?.success === false || !!out?.error;
    if (failed) {
      const err = out?.error || out?.message || exec.errors || `ComsSystem returned ${code || exec.status}`;
      console.error("ComsSystem reported failure:", err);
      return json({ ok: false, status: "failed", error: String(err).slice(0, 300) });
    }
    return json({ ok: true, status: "sent", message_id: out?.message_id || out?.messageId || exec.$id });
  } catch (e) {
    console.error("ComsSystem unreachable:", e);
    return json({ ok: false, status: "failed", error: (e as Error).message || "ComsSystem unreachable" });
  }
});
