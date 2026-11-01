import { json, preflight, readBody } from "../_shared/admin.ts";

const MODEL = "google/gemini-3.8-flash";

/**
 * Admin-side content structurer. Takes raw chapter text and returns clean
 * learning objectives plus a lesson outline the catalog can persist directly.
 */
Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;

  try {
    const geminiKey = Deno.env.get("GEMINI_API_KEY");
    const lovableKey = Deno.env.get("LOVABLE_API_KEY");
    const apiKey = geminiKey || lovableKey;
    if (!apiKey) return json({ error: "AI is not configured" }, 500);

    const body = await readBody<Record<string, unknown>>(req);
    const raw = String(body.raw ?? "").trim();
    const title = String(body.title ?? "").trim();
    const level = String(body.level ?? "General");
    const category = String(body.category ?? "");
    const description = String(body.description ?? "").trim();

    if (!raw && !description) {
      return json({ error: "raw content or description is required" }, 400);
    }

    const system = [
      "You are Dipa, the Adesua curriculum structurer for African learners.",
      "Restructure raw teaching material into a clean pedagogical course.",
      "CRITICAL: never summarise, shorten or omit any part of the supplied content. You only arrange and proofread it.",
      "Every sentence of the raw content must appear across the lesson bodies. Split long material into multiple lessons instead of condensing it.",
      "Never use markdown asterisks, bold markers or code fences inside lesson bodies — plain professional prose only.",
      "Proofread grammar, keep the author's meaning, use plain language and West African examples where natural.",
      "Return STRICT JSON only, no markdown fences, matching:",
      '{"objectives": ["..."], "lessons": [{"title": "...", "body": "..."}], "summary": "..."}',
      "Produce as many lessons as the material needs (3 to 20). Lesson bodies carry the FULL original text, reorganised.",
    ].join("\n");

    const user = [
      title ? `Material title: ${title}` : "",
      category ? `Category: ${category}` : "",
      `Target level: ${level}`,
      description ? `Description: ${description}` : "",
      // Never slice authored material. Silent slicing was the original cause of
      // long courses losing every sentence after character 24,000.
      raw ? `Raw content:\n${raw}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    let content = "";

    if (geminiKey) {
      try {
        const gRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ role: "user", parts: [{ text: `${system}\n\n${user}` }] }],
            }),
          }
        );
        if (gRes.ok) {
          const gJson = await gRes.json();
          content = gJson?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
        } else {
          console.error("Gemini API error in dipa-structure:", gRes.status, await gRes.text());
        }
      } catch (geminiErr) {
        console.warn("Gemini network error in dipa-structure:", geminiErr);
      }
    }

    if (!content && lovableKey) {
      const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${lovableKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: MODEL,
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
        }),
      });

      if (res.status === 429) return json({ error: "Dipa is busy. Please try again shortly." }, 429);
      if (res.status === 402) return json({ error: "AI credits exhausted. Please top up." }, 402);
      if (!res.ok) {
        const text = await res.text();
        console.error("gateway error", res.status, text);
        return json({ error: "Dipa could not process this content right now." }, 502);
      }

      const data = await res.json();
      content = data?.choices?.[0]?.message?.content ?? "";
    }
    const cleaned = content.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();

    let parsed: { objectives?: unknown; lessons?: unknown; summary?: unknown } = {};
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      const start = cleaned.indexOf("{");
      const end = cleaned.lastIndexOf("}");
      if (start >= 0 && end > start) {
        try {
          parsed = JSON.parse(cleaned.slice(start, end + 1));
        } catch {
          return json({ error: "Dipa returned an unreadable structure. Try again." }, 502);
        }
      } else {
        return json({ error: "Dipa returned an unreadable structure. Try again." }, 502);
      }
    }

    const objectives = Array.isArray(parsed.objectives)
      ? parsed.objectives.map((o) => String(o)).filter(Boolean)
      : [];
    const lessons = Array.isArray(parsed.lessons)
      ? parsed.lessons
          .map((l) => {
            const row = (l ?? {}) as Record<string, unknown>;
            return { title: String(row.title ?? "").trim(), body: String(row.body ?? "").trim() };
          })
          .filter((l) => l.title || l.body)
      : [];

    return json({
      ok: true,
      objectives,
      lessons,
      summary: typeof parsed.summary === "string" ? parsed.summary : "",
    });
  } catch (e) {
    console.error(e);
    return json({ error: e instanceof Error ? e.message : "unexpected error" }, 500);
  }
});
