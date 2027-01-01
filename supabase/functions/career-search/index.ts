import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { buildCareerPrompt } from "./careerPrompt.ts";
import { buildCareerVisualPrompts } from "./visualPrompts.ts";
import {
  buildCareerResearchEvidence,
  generateCareerResponse,
  generateCloudflareCareerResponse,
  generateCloudflareCareerVisual,
  searchCareerSources,
} from "./providers.ts";

const DEFAULT_MODEL = "gemini-3.8-flash";
const DEFAULT_GROQ_MODEL = "openai/gpt-oss-20b";
const DEFAULT_CLOUDFLARE_TEXT_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const DEFAULT_CLOUDFLARE_IMAGE_MODEL = "@cf/black-forest-labs/flux-1-schnell";
const FALLBACK_MODELS = [
  "gemini-3.6-flash",
  "gemini-flash-latest",
  "gemini-3.5-flash-lite",
];
const IMAGE_MODELS = [
  "gemini-3.1-flash-image",
  "gemini-3.1-flash-lite-image",
  "gemini-2.5-flash-image",
];
const RETRYABLE_STATUSES = new Set([429, 500, 502, 503, 504]);
const TOTAL_TIME_BUDGET_MS = 52000;

function buildModelQueue(primaryModel: string): string[] {
  const seen = new Set<string>();
  const queue: string[] = [];
  for (const candidate of [primaryModel, ...FALLBACK_MODELS]) {
    const trimmed = candidate.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    queue.push(trimmed);
  }
  return queue;
}

function modelEndpoint(model: string): string {
  return `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;
}

const DIPA_SYSTEM_INSTRUCTION = [
  "You are Dipa, Adesua's own AI career intelligence guide.",
  "Never identify yourself as Gemini, Google, DeepMind, a large language model, or any third-party AI provider.",
  "Never mention internal APIs, backend services, models, keys, Supabase, Lovable, gateways, or search tools.",
  "If asked who you are, say only that you are Dipa, Adesua's AI career guide.",
  "Write clear, accurate, plain text with zero markdown formatting, asterisks, or bullet characters inside JSON strings.",
].join(" ");

function stripAsterisks(value: string): string {
  return value
    .replace(/^\s*(?:[*•\-+–—]+|\d+\.)\s+/, "")
    .replace(/\*\*\*(.+?)\*\*\*/g, "$1")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/\*/g, "")
    .replace(/__(.+?)__/g, "$1")
    .replace(/`{1,3}/g, "")
    .replace(/^\s*#{1,6}\s+/, "")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function scrubBrandMentions(value: string): string {
  return value
    .replace(/\b(?:i\s+am|i'm|as)\s+gemini(?:\s*,?\s*(?:a\s+)?large\s+language\s+model)?(?:\s+(?:built|created|developed|trained|made)\s+by\s+google)?\b/gi, "I am Dipa, Adesua's AI career guide")
    .replace(/\bpowered\s+by\s+(?:google(?:\s+(?:gemini|ai))?|deepmind|lovable(?:\s+ai)?|openai|anthropic|gemini(?:\s+ai)?)\b/gi, (m) => (m[0] === "P" ? "Powered by Dipa" : "powered by Dipa"))
    .replace(/\b(?:built|created|developed|trained|made)\s+by\s+(?:google|deepmind|lovable|openai|anthropic)(?:\s+ai)?\b/gi, "built for Adesua")
    .replace(/\b(?:google\s+gemini|gemini\s+api|gemini\s+ai|google\s+ai\s+studio|google\s+search\s+grounding|lovable\s+ai)\b/gi, "Dipa")
    .replace(/\bgemini(?:\s+(?:\d+(?:\.\d+)?|flash|pro|ultra|lite|ai|model))*\b/gi, "Dipa")
    .replace(/\blarge\s+language\s+model\b/gi, "AI career guide")
    .replace(/\b(?:supabase|lovable|deepmind)\b/gi, "Adesua")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function sanitizeCareerValue(value: unknown): unknown {
  if (typeof value === "string") return scrubBrandMentions(stripAsterisks(value));
  if (Array.isArray(value)) return value.map((item) => sanitizeCareerValue(item));
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (k === "url" || k === "uri") {
        out[k] = typeof v === "string" ? v.trim() : v;
      } else {
        out[k] = sanitizeCareerValue(v);
      }
    }
    return out;
  }
  return value;
}

function parseCareerJson(raw: string): Record<string, unknown> | null {
  const cleaned = raw
    .replace(/^\s*```(?:json)?\s*/i, "")
    .replace(/\s*```\s*$/, "")
    .trim();
  try {
    const parsed = JSON.parse(cleaned);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        const parsed = JSON.parse(cleaned.slice(start, end + 1));
        return parsed && typeof parsed === "object" ? parsed : null;
      } catch {
        return null;
      }
    }
    return null;
  }
}

function extractResponseText(data: Record<string, unknown> | null): string {
  const candidates = data?.candidates;
  if (!Array.isArray(candidates) || !candidates.length) return "";
  const parts = (candidates[0] as { content?: { parts?: { text?: string }[] } })?.content?.parts;
  if (!Array.isArray(parts)) return "";
  return parts.map((part) => (typeof part?.text === "string" ? part.text : "")).join("");
}

function extractGroundedSources(data: Record<string, unknown> | null): { uri: string; title?: string }[] {
  const candidates = data?.candidates;
  if (!Array.isArray(candidates) || !candidates.length) return [];
  const chunks = (
    candidates[0] as { groundingMetadata?: { groundingChunks?: { web?: { uri?: string; title?: string } }[] } }
  )?.groundingMetadata?.groundingChunks;
  if (!Array.isArray(chunks)) return [];
  const seen = new Set<string>();
  const out: { uri: string; title?: string }[] = [];
  for (const chunk of chunks) {
    const uri = chunk?.web?.uri?.trim();
    if (!uri || !uri.startsWith("https://") || seen.has(uri)) continue;
    seen.add(uri);
    const title = chunk?.web?.title ? scrubBrandMentions(stripAsterisks(chunk.web.title)) : undefined;
    out.push({ uri, title });
  }
  return out;
}

function extractInlineImage(data: Record<string, unknown> | null): string | null {
  const candidates = data?.candidates;
  if (!Array.isArray(candidates)) return null;

  for (const candidate of candidates as Array<{
    content?: {
      parts?: Array<{
        inlineData?: { mimeType?: string; data?: string };
        inline_data?: { mime_type?: string; data?: string };
      }>;
    };
  }>) {
    const parts = candidate?.content?.parts;
    if (!Array.isArray(parts)) continue;
    for (const part of parts) {
      const mimeType = part?.inlineData?.mimeType || part?.inline_data?.mime_type;
      const base64 = part?.inlineData?.data || part?.inline_data?.data;
      if (
        typeof mimeType === "string" &&
        /^image\/(?:png|jpeg|jpg|webp)$/i.test(mimeType) &&
        typeof base64 === "string" &&
        base64.length > 100
      ) {
        return "data:" + mimeType + ";base64," + base64;
      }
    }
  }
  return null;
}

async function generateCareerVisual(
  prompt: string,
  caption: string,
  imageModels: string[],
  headers: Record<string, string>,
): Promise<{ visual: { dataUrl: string; caption: string } | null; rateLimited: boolean }> {
  for (const activeModel of imageModels) {
    try {
      const res = await fetch(modelEndpoint(activeModel), {
        method: "POST",
        headers,
        signal: AbortSignal.timeout(10000),
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            responseModalities: ["TEXT", "IMAGE"],
          },
        }),
      });
      if (!res.ok) {
        if (res.status === 429 || res.status === 401 || res.status === 403) {
          console.warn("career-search: Gemini image credentials/quota unavailable; use Cloudflare fallback.");
          return { visual: null, rateLimited: true };
        }
        console.warn("career-search: visual [" + activeModel + "] returned " + res.status);
        continue;
      }
      const data = await res.json() as Record<string, unknown>;
      const dataUrl = extractInlineImage(data);
      if (dataUrl) return { visual: { dataUrl, caption }, rateLimited: false };
    } catch (err) {
      console.warn("career-search: visual [" + activeModel + "] notice:", err);
    }
  }
  return { visual: null, rateLimited: false };
}

function extractUpstreamErrorMessage(payloadText: string): string {
  try {
    const parsed = JSON.parse(payloadText);
    const msg = parsed?.error?.message;
    return typeof msg === "string" ? msg : payloadText.slice(0, 240);
  } catch {
    return payloadText.slice(0, 240);
  }
}

function isRetryableStatus(status: number): boolean {
  return RETRYABLE_STATUSES.has(status);
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey =
      Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const providerKey = Deno.env.get("GEMINI_API_KEY")?.trim() || "";
    const model = Deno.env.get("GEMINI_MODEL")?.trim() || DEFAULT_MODEL;
    const groqApiKey = Deno.env.get("GROQ_API_KEY")?.trim() || "";
    const groqModel = Deno.env.get("GROQ_MODEL")?.trim() || DEFAULT_GROQ_MODEL;
    const tavilyApiKey = Deno.env.get("TAVILY_API_KEY")?.trim() || "";
    const cloudflareAccountId = Deno.env.get("CLOUDFLARE_ACCOUNT_ID")?.trim() || "";
    const cloudflareApiToken = Deno.env.get("CLOUDFLARE_API_TOKEN")?.trim() || "";
    const cloudflareTextModel = Deno.env.get("CLOUDFLARE_TEXT_MODEL")?.trim() || DEFAULT_CLOUDFLARE_TEXT_MODEL;
    const cloudflareImageModel = Deno.env.get("CLOUDFLARE_IMAGE_MODEL")?.trim() || DEFAULT_CLOUDFLARE_IMAGE_MODEL;

    if (!supabaseUrl || !supabaseAnonKey) {
      console.error("career-search: auth environment variables are missing.");
      return json(
        { error: "Dipa Career Intelligence is temporarily unavailable. Please try again shortly." },
        503
      );
    }

    const authHeader = req.headers.get("Authorization") ?? "";
    const accessToken = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!accessToken) {
      return json({ error: "Sign in to search careers with Dipa." }, 401);
    }

    const caller = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const { data: userData, error: userError } = await caller.auth
      .getUser(accessToken)
      .catch(() => ({ data: { user: null }, error: new Error("Auth verification failed") }));
    if (userError || !userData?.user) {
      return json({ error: "Your Adesua session has expired. Please sign in again." }, 401);
    }

    if (!providerKey && !groqApiKey && !(cloudflareAccountId && cloudflareApiToken)) {
      console.error("career-search: no text-generation provider credentials are configured.");
      return json(
        { error: "Dipa Career Intelligence is temporarily unavailable. Please try again shortly." },
        503
      );
    }

    const body = await req.json().catch(() => ({}));
    const rawMessages = Array.isArray(body.messages) ? body.messages : [];
    const lastMessage = rawMessages.length ? rawMessages[rawMessages.length - 1]?.content : "";
    const query = String(
      typeof body.query === "string" && body.query.trim() ? body.query : lastMessage
    )
      .trim()
      .slice(0, 300);

    if (!query) {
      return json({ error: "Please enter a career or field for Dipa to explore." }, 400);
    }

    const dbClient = serviceRoleKey
      ? createClient(supabaseUrl, serviceRoleKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        })
      : createClient(supabaseUrl, supabaseAnonKey, {
          global: { headers: { Authorization: `Bearer ${accessToken}` } },
          auth: { persistSession: false, autoRefreshToken: false },
        });

    const { data: settings } = await dbClient
      .from("platform_settings")
      .select("dipa_enabled")
      .maybeSingle();
    if (settings && settings.dipa_enabled === false) {
      return json({ error: "Dipa is currently disabled by the administrator." }, 403);
    }

    let { data: profile, error: profileError } = await dbClient
      .from("profiles")
      .select("level, career_assessment_required")
      .eq("id", userData.user.id)
      .maybeSingle();

    // The frontend may be deployed before the profile-column migration reaches
    // the active project. In that case, existing accounts have no enforcement
    // marker yet and must keep working. Retry with the pre-rollout schema and
    // treat those existing profiles as exempt; new JHS/SHS registration still
    // requires the migration because cloud-accounts persists the explicit flag.
    const profileErrorText = profileError
      ? `${(profileError as { code?: string }).code || ""} ${profileError.message || ""}`
      : "";
    if (
      profileError &&
      /career_assessment_required|42703|PGRST204/i.test(profileErrorText)
    ) {
      const legacyProfile = await dbClient
        .from("profiles")
        .select("level")
        .eq("id", userData.user.id)
        .maybeSingle();
      if (!legacyProfile.error && legacyProfile.data) {
        profile = {
          ...legacyProfile.data,
          career_assessment_required: false,
        } as typeof profile;
        profileError = null;
      } else {
        profileError = legacyProfile.error || profileError;
      }
    }

    if (profileError || !profile) {
      console.error("career-search: learner profile could not be verified.", profileError);
      return json(
        { error: "Dipa could not verify your learner profile right now. Please try again shortly." },
        503
      );
    }

    // Career Center access is based only on the learner's verified subscription.
    // Test Mode can enable test-plan activation through subscription-manage, but
    // it must never bypass this feature's subscription check directly.
    const { data: subscription, error: subscriptionError } = await dbClient
      .from("subscriptions")
      .select("plan,status,period_end")
      .eq("user_id", userData.user.id)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (subscriptionError) {
      console.error("career-search: subscription could not be verified.", subscriptionError);
      return json({ error: "Your Pro subscription could not be verified. Please try again shortly." }, 503);
    }

    const periodEndMs = subscription?.period_end ? Date.parse(subscription.period_end) : Number.NaN;
    const periodIsValid = Number.isFinite(periodEndMs) && periodEndMs > Date.now();
    const hasActivePro =
      subscription?.plan === "pro" &&
      subscription.status === "active" &&
      periodIsValid;

    if (!hasActivePro) {
      return json(
        {
          error: "Career Center is included in the Pro Plan. Upgrade to Pro to access Career Intelligence.",
          plan_required: true,
          required_plan: "pro",
        },
        403,
      );
    }

    if (profile.career_assessment_required === true) {
      const { data: completedAssessment, error: assessmentError } = await dbClient
        .from("assessments")
        .select("id")
        .eq("user_id", userData.user.id)
        .eq("section", "Multi-Stage Profile")
        .limit(1)
        .maybeSingle();

      if (assessmentError) {
        console.error("career-search: compulsory assessment status could not be verified.", assessmentError);
        return json(
          { error: "Dipa could not verify your assessment status right now. Please try again shortly." },
          503
        );
      }
      if (!completedAssessment) {
        return json(
          {
            error: "Complete your required Career Readiness Assessment before using Career Center.",
            assessment_required: true,
          },
          403
        );
      }
    }

    const level =
      typeof body.user_level === "string" && body.user_level.trim()
        ? body.user_level.trim().slice(0, 40)
        : String(profile.level || "").trim().slice(0, 40);

    const locationHint =
      typeof body.location === "string" && body.location.trim()
        ? body.location.trim().slice(0, 80)
        : "Ghana";

    const requestHeaders: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (providerKey) requestHeaders["x-goog-api-key"] = providerKey;

    if (body.action === "visuals") {
      const careerTitle = scrubBrandMentions(
        stripAsterisks(typeof body.title === "string" && body.title.trim() ? body.title.trim() : query)
      ).slice(0, 120);
      const imageModelOverride = Deno.env.get("GEMINI_IMAGE_MODEL")?.trim();
      const imageModels = imageModelOverride
        ? [imageModelOverride, ...IMAGE_MODELS.filter((m) => m !== imageModelOverride)]
        : IMAGE_MODELS;
      const prompts = buildCareerVisualPrompts(query, careerTitle);

      // Generate the requested scenes concurrently. Each scene tries Gemini
      // first, then Cloudflare FLUX; the UI keeps Commons as the final fallback.
      const settled = await Promise.all(prompts.map(async (item) => {
        let visual: { dataUrl: string; caption: string } | null = null;
        if (providerKey) {
          const generated = await generateCareerVisual(item.prompt, item.caption, imageModels, requestHeaders);
          visual = generated.visual;
        }
        if (!visual && cloudflareAccountId && cloudflareApiToken) {
          visual = await generateCloudflareCareerVisual(
            item.prompt,
            item.caption,
            cloudflareAccountId,
            cloudflareApiToken,
            cloudflareImageModel,
          );
        }
        return visual;
      }));
      const visuals = settled.filter(
        (visual): visual is { dataUrl: string; caption: string } => visual !== null
      );
      return json({ visuals });
    }

    const basePrompt = buildCareerPrompt(query, level, locationHint);
    let tavilySources: { uri: string; title?: string; snippet?: string }[] = [];
    try {
      tavilySources = await searchCareerSources(query, locationHint, tavilyApiKey);
    } catch (error) {
      console.warn("career-search: Tavily unavailable; Gemini grounded search will be used.", error);
    }
    const prompt = buildCareerResearchEvidence(basePrompt, tavilySources);
    const modelQueue = providerKey ? buildModelQueue(model) : [];
    const startedAt = Date.now();
    const remainingMs = () => TOTAL_TIME_BUDGET_MS - (Date.now() - startedAt);

    let parsedResult: Record<string, unknown> | null = null;
    let sources: { uri: string; title?: string }[] = tavilySources.map(({ uri, title }) => ({ uri, title }));
    let grounded = sources.length > 0;
    let lastStatus = 0;

    // 1. Grounded research across the model queue (skips overloaded/unavailable models quickly).
    const groundedModels = modelQueue.slice(0, 3);
    for (let i = 0; i < groundedModels.length && !parsedResult; i++) {
      const activeModel = groundedModels[i];
      const budget = remainingMs();
      if (budget < 6000) break;
      const maxAttempts = i === 0 ? 2 : 1;

      for (let attempt = 0; attempt < maxAttempts && !parsedResult; attempt++) {
        const timeoutMs = Math.min(22000, Math.max(5000, remainingMs() - 2000));
        try {
          const res = await fetch(modelEndpoint(activeModel), {
            method: "POST",
            headers: requestHeaders,
            signal: AbortSignal.timeout(timeoutMs),
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: DIPA_SYSTEM_INSTRUCTION }] },
              contents: [{ role: "user", parts: [{ text: prompt }] }],
              tools: [{ google_search: {} }],
              generationConfig: { temperature: 0.2 },
            }),
          });

          if (isRetryableStatus(res.status)) {
            lastStatus = res.status;
            const upstreamMsg = extractUpstreamErrorMessage(await res.text());
            console.warn(
              `career-search: grounded [${activeModel}] attempt ${attempt + 1} returned ${res.status}: ${upstreamMsg}`
            );
            if (attempt + 1 < maxAttempts && remainingMs() > 8000) {
              await delay(1000);
              continue;
            }
            break;
          }

          if (!res.ok) {
            lastStatus = res.status;
            const upstreamMsg = extractUpstreamErrorMessage(await res.text());
            console.error(`career-search: grounded [${activeModel}] error ${res.status}: ${upstreamMsg}`);
            if (res.status === 401 || res.status === 403 || /api key/i.test(upstreamMsg)) {
              console.warn("career-search: Gemini credential rejected; continuing to the next configured provider.");
            }
            // 400 (e.g. tool unsupported on a model) or 404 (model missing): try next fallback model.
            break;
          }

          const data = (await res.json()) as Record<string, unknown>;
          const raw = extractResponseText(data);
          const parsed = parseCareerJson(raw);
          if (parsed && typeof parsed.title === "string" && parsed.title.trim()) {
            parsedResult = parsed;
            const groundedSources = extractGroundedSources(data);
            const seenSources = new Set(sources.map((source) => source.uri));
            for (const source of groundedSources) {
              if (!seenSources.has(source.uri)) {
                sources.push(source);
                seenSources.add(source.uri);
              }
            }
            grounded = sources.length > 0;
          } else {
            console.warn(
              `career-search: grounded [${activeModel}] returned non-JSON; trying next model or structured fallback.`
            );
            break;
          }
        } catch (err) {
          const isTimeout = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
          console.warn(
            `career-search: grounded [${activeModel}] attempt ${attempt + 1} ${isTimeout ? "timed out" : "failed"}:`,
            err
          );
          lastStatus = isTimeout ? 504 : 503;
          break;
        }
      }
    }

    // 2. Fallback: structured JSON generation across the model queue without search tool.
    if (!parsedResult) {
      for (const activeModel of modelQueue) {
        if (parsedResult) break;
        const budget = remainingMs();
        if (budget < 5000) break;
        const timeoutMs = Math.min(18000, Math.max(4000, budget - 1000));

        try {
          const res = await fetch(modelEndpoint(activeModel), {
            method: "POST",
            headers: requestHeaders,
            signal: AbortSignal.timeout(timeoutMs),
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: DIPA_SYSTEM_INSTRUCTION }] },
              contents: [{ role: "user", parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.2,
                responseMimeType: "application/json",
              },
            }),
          });

          if (isRetryableStatus(res.status)) {
            lastStatus = res.status;
            const upstreamMsg = extractUpstreamErrorMessage(await res.text());
            console.warn(
              `career-search: fallback [${activeModel}] returned ${res.status}: ${upstreamMsg}`
            );
            continue;
          }

          if (res.ok) {
            const data = (await res.json()) as Record<string, unknown>;
            const parsed = parseCareerJson(extractResponseText(data));
            if (parsed && typeof parsed.title === "string" && parsed.title.trim()) {
              parsedResult = parsed;
              grounded = sources.length > 0;
            }
          } else {
            lastStatus = res.status;
            const upstreamMsg = extractUpstreamErrorMessage(await res.text());
            console.error(`career-search: fallback [${activeModel}] error ${res.status}: ${upstreamMsg}`);
            if (res.status === 401 || res.status === 403 || /api key/i.test(upstreamMsg)) {
              console.warn("career-search: Gemini credential rejected in structured fallback; switching to Groq/Cloudflare.");
              break;
            }
          }
        } catch (err) {
          const isTimeout = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
          console.warn(
            `career-search: fallback [${activeModel}] ${isTimeout ? "timed out" : "failed"}:`,
            err
          );
          lastStatus = isTimeout ? 504 : 503;
        }
      }
    }

    // Groq provides an independent second text-generation path.
    if (!parsedResult && groqApiKey) {
      try {
        const raw = await generateCareerResponse(prompt, groqApiKey, groqModel);
        const parsed = parseCareerJson(raw);
        if (parsed && typeof parsed.title === "string" && parsed.title.trim()) {
          parsedResult = parsed;
        }
      } catch (error) {
        console.warn("career-search: Groq text fallback failed.", error);
      }
    }

    // Cloudflare Workers AI is the independent third text-generation path.
    if (!parsedResult && cloudflareAccountId && cloudflareApiToken) {
      try {
        const raw = await generateCloudflareCareerResponse(
          prompt,
          cloudflareAccountId,
          cloudflareApiToken,
          cloudflareTextModel,
        );
        const parsed = parseCareerJson(raw);
        if (parsed && typeof parsed.title === "string" && parsed.title.trim()) {
          parsedResult = parsed;
        }
      } catch (error) {
        console.warn("career-search: Cloudflare text fallback failed.", error);
      }
    }

    if (!parsedResult) {
      if (lastStatus === 429) {
        return json(
          { error: "Dipa is handling a lot of requests right now. Please wait a moment and try again." },
          429
        );
      }
      if (lastStatus === 503 || lastStatus === 502 || lastStatus === 504) {
        return json(
          { error: "Dipa is momentarily busy. Please try your search again in a few seconds." },
          503
        );
      }
      return json(
        { error: "Dipa could not finish researching this career right now. Please try again." },
        502
      );
    }

    return json({
      result: sanitizeCareerValue(parsedResult),
      sources,
      level,
      grounded,
    });
  } catch (err) {
    console.error("career-search unexpected error:", err);
    return json({ error: "Dipa could not complete this search right now. Please try again." }, 500);
  }
});
