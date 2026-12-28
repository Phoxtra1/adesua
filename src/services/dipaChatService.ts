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

/** All Dipa modes, including Career Center, use the existing Lovable AI backend. */
export async function askDipa(payload: DipaPayload): Promise<DipaResponse> {
  const { data, error } = await legacySupabase.functions.invoke<DipaResponse>("dipa-chat", { body: payload });
  if (error) {
    let message = error.message;
    try { message = (await (error as any).context?.json())?.error || message; } catch { /* preserve original */ }
    throw new Error(`Dipa service unavailable on the legacy backend: ${message}`);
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
