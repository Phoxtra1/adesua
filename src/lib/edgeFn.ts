import { supabase } from "@/integrations/supabase/client";

/**
 * Every privileged operation goes through an edge function that holds the
 * service-role / Appwrite server key server-side. There is deliberately NO
 * direct-table fallback: a learner session must never be able to perform an
 * administrative write, and a failure here is surfaced instead of silently
 * faked.
 */
const FUNCTIONS_BASE = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1`;
const PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

/**
 * Direct transport to the edge functions. We do NOT use supabase.functions.invoke
 * here: that wrapper collapses every transport hiccup into an opaque
 * "Failed to send request to the Edge Function" with no status or body, and it
 * has no retry. A plain fetch gives us the real status, the real server message,
 * and a bounded retry for cold starts / transient network drops.
 */
export async function callAdminFn<T = any>(
  name: string,
  body: Record<string, unknown>,
  attempts = 3,
): Promise<T> {
  let lastMessage = `Request to ${name} failed`;

  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const session = (await supabase.auth.getSession()).data.session;
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        apikey: PUBLISHABLE_KEY,
      };
      if (session?.access_token) headers.Authorization = `Bearer ${session.access_token}`;

      const res = await fetch(`${FUNCTIONS_BASE}/${name}`, {
        method: "POST",
        headers,
        body: JSON.stringify(body ?? {}),
      });

      const text = await res.text();
      let payload: any = null;
      try {
        payload = text ? JSON.parse(text) : null;
      } catch {
        payload = null;
      }

      if (res.ok && payload && payload.error === undefined) return payload as T;

      lastMessage =
        payload?.error ||
        (text && text.slice(0, 300)) ||
        `${name} responded with ${res.status}`;

      // 4xx are deterministic — retrying cannot help.
      if (res.status >= 400 && res.status < 500) break;
    } catch (e: any) {
      lastMessage =
        e?.message === "Failed to fetch"
          ? `Could not reach ${name}. Please check your connection and try again.`
          : e?.message || lastMessage;
    }

    if (attempt < attempts) await new Promise((r) => setTimeout(r, 400 * attempt));
  }

  throw new Error(lastMessage);
}
