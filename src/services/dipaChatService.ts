import { supabase } from "@/integrations/supabase/client";
import { legacySupabase } from "@/integrations/supabase/legacyClient";
import { cleanInline } from "@/lib/contentFormat";

export interface DipaMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface DipaPayload {
  messages: DipaMessage[];
  thread_id?: string;
  book_id?: string | null;
  career_id?: string | null;
  mode?: string;
  custom_content?: string | null;
  lesson_title?: string | null;
  lesson_body?: string | null;
  user_level?: string;
  category?: string;
  category_label?: string;
  case_incident?: string;
  activity_topic?: string;
  activity_type?: string;
  prompt?: string;
}

export interface DipaResponse {
  thread_id?: string;
  reply: string;
  score?: number | null;
  error?: string;
}

/** Main learning Dipa runs on the new Supabase project; Career Center research alone uses the legacy AI project. */
export async function askDipa(payload: DipaPayload): Promise<DipaResponse> {
  const isCareerCenter = payload.mode === "career_center_search";
  const client = isCareerCenter ? legacySupabase : supabase;
  const headers: Record<string, string> = {};
  if (isCareerCenter) {
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    const accessToken = sessionData.session?.access_token;
    if (sessionError || !accessToken) throw new Error("Your Adesua session has expired. Please sign in again.");
    headers["x-adesua-user-token"] = accessToken;
  }
  const { data, error } = await client.functions.invoke<DipaResponse>("dipa-chat", { body: payload, ...(Object.keys(headers).length ? { headers } : {}) });
  if (error) {
    let message = error.message;
    try { message = (await (error as any).context?.json())?.error || message; } catch { /* preserve original */ }
    throw new Error(`Dipa service unavailable: ${message}`);
  }
  if (!data || typeof data.reply !== "string" || !data.reply.trim()) {
    throw new Error("Dipa service returned an empty response from the legacy backend.");
  }
  return {
    thread_id: data.thread_id || payload.thread_id,
    reply: cleanInline(data.reply),
    score: typeof data.score === "number" ? data.score : null,
  };
}
