import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const MODEL = "google/gemini-2.5-flash";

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
    const apiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!apiKey) return json({ error: "AI is not configured" }, 500);

    const caller = createClient(url, anon, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData } = await caller.auth.getUser();
    const user = userData.user;
    if (!user) return json({ error: "unauthorized" }, 401);

    const admin = createClient(url, service);

    const { data: settings } = await admin
      .from("platform_settings")
      .select("dipa_enabled")
      .maybeSingle();
    if (settings && settings.dipa_enabled === false) {
      return json({ error: "Dipa is currently disabled by the administrator." }, 403);
    }

    const body = await req.json().catch(() => ({}));
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const threadId: string = typeof body.thread_id === "string" ? body.thread_id : crypto.randomUUID();
    const bookId: string | null = typeof body.book_id === "string" ? body.book_id : null;

    if (!messages.length) return json({ error: "messages is required" }, 400);
    const last = messages[messages.length - 1];
    if (!last || typeof last.content !== "string" || !last.content.trim()) {
      return json({ error: "the last message must contain text" }, 400);
    }

    // Lesson context
    let context = "";
    if (bookId) {
      const { data: book } = await admin
        .from("books")
        .select("title, author, description, objectives, lessons, dipa_notes, level")
        .eq("id", bookId)
        .maybeSingle();
      if (book) {
        const lessons = Array.isArray(book.lessons) ? book.lessons : [];
        context = [
          `Material: ${book.title} by ${book.author} (${book.level})`,
          `Description: ${book.description ?? ""}`,
          book.objectives ? `Objectives: ${book.objectives}` : "",
          book.dipa_notes ? `Tutor notes: ${book.dipa_notes}` : "",
          lessons
            .slice(0, 12)
            .map((l: Record<string, string>, i: number) => `Lesson ${i + 1}: ${l.title}\n${(l.body ?? "").slice(0, 1200)}`)
            .join("\n\n"),
        ]
          .filter(Boolean)
          .join("\n");
      }
    }

    const { data: profile } = await admin
      .from("profiles")
      .select("name, level, language, career_interests")
      .eq("id", user.id)
      .maybeSingle();

    const system = [
      "You are Dipa, the Adesua learning companion for African learners.",
      "Explain clearly, step by step, in plain language. Use short paragraphs and examples relevant to Ghana and West Africa.",
      "Never invent facts about a learner's institution, results or eligibility. Encourage curiosity and practice.",
      profile ? `Learner: ${profile.name} (${profile.level}). Preferred language: ${profile.language}.` : "",
      context ? `Use this learning material as your primary source:\n${context}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    await admin.from("dipa_messages").insert({
      user_id: user.id,
      thread_id: threadId,
      role: "user",
      content: last.content,
      book_id: bookId,
    });

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: "system", content: system },
          ...messages.slice(-12).map((m: Record<string, string>) => ({
            role: m.role === "assistant" ? "assistant" : "user",
            content: String(m.content ?? ""),
          })),
        ],
      }),
    });

    if (res.status === 429) return json({ error: "Dipa is busy. Please try again shortly." }, 429);
    if (res.status === 402) return json({ error: "AI credits exhausted. Please top up." }, 402);
    if (!res.ok) {
      const text = await res.text();
      console.error("gateway error", res.status, text);
      return json({ error: "Dipa could not answer right now." }, 500);
    }

    const payload = await res.json();
    const reply: string = payload?.choices?.[0]?.message?.content ?? "";

    await admin.from("dipa_messages").insert({
      user_id: user.id,
      thread_id: threadId,
      role: "assistant",
      content: reply,
      book_id: bookId,
    });

    return json({ thread_id: threadId, reply });
  } catch (e) {
    console.error(e);
    return json({ error: "unexpected error" }, 500);
  }
});
