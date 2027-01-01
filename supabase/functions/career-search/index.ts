import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { buildCareerVisualPrompts } from "./visualPrompts.ts";
import { buildCareerPrompt } from "./careerPrompt.ts";
import {
  buildCareerResearchEvidence,
  generateCareerResponse,
  generateGeminiCareerResponse,
  generateGeminiCareerVisual,
  generateCloudflareCareerResponse,
  generateCloudflareCareerVisual,
  searchCareerSources,
} from "./providers.ts";

const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";
const GEMINI_IMAGE_MODELS = [
  "gemini-3.1-flash-image",
  "gemini-3.1-flash-lite-image",
  "gemini-2.5-flash-image",
];
const DEFAULT_GROQ_MODEL = "openai/gpt-oss-20b";
const DEFAULT_CLOUDFLARE_IMAGE_MODEL = "@cf/black-forest-labs/flux-1-schnell";
const DEFAULT_CLOUDFLARE_TEXT_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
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
    const geminiApiKey = Deno.env.get("GEMINI_API_KEY")?.trim() || "";
    const geminiModel = Deno.env.get("GEMINI_MODEL")?.trim() || DEFAULT_GEMINI_MODEL;
    const groqApiKey = Deno.env.get("GROQ_API_KEY")?.trim() || "";
    const groqModel = Deno.env.get("GROQ_MODEL")?.trim() || DEFAULT_GROQ_MODEL;
    const tavilyApiKey = Deno.env.get("TAVILY_API_KEY")?.trim() || "";
    const cloudflareAccountId = Deno.env.get("CLOUDFLARE_ACCOUNT_ID")?.trim() || "";
    const cloudflareApiToken = Deno.env.get("CLOUDFLARE_API_TOKEN")?.trim() || "";
    const cloudflareImageModel =
      Deno.env.get("CLOUDFLARE_IMAGE_MODEL")?.trim() || DEFAULT_CLOUDFLARE_IMAGE_MODEL;
    const cloudflareTextModel =
      Deno.env.get("CLOUDFLARE_TEXT_MODEL")?.trim() || DEFAULT_CLOUDFLARE_TEXT_MODEL;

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

    const { data: settings, error: settingsError } = await dbClient
      .from("platform_settings")
      .select("dipa_enabled")
      .maybeSingle();
    if (settingsError) {
      console.error("career-search: platform settings could not be verified.", settingsError);
      return json({ error: "Career Center access settings are temporarily unavailable." }, 503);
    }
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

    if (body.action === "visuals") {
      const careerTitle = scrubBrandMentions(
        stripAsterisks(typeof body.title === "string" && body.title.trim() ? body.title.trim() : query)
      ).slice(0, 120);
      const prompts = buildCareerVisualPrompts(query, careerTitle);
      const imageOverride = Deno.env.get("GEMINI_IMAGE_MODEL")?.trim();
      const imageModels = [
        ...(imageOverride ? [imageOverride] : []),
        ...GEMINI_IMAGE_MODELS,
      ].filter((model, index, all) => model && all.indexOf(model) === index);

      const visuals: { dataUrl: string; caption: string }[] = [];
      for (const item of prompts) {
        let visual: { dataUrl: string; caption: string } | null = null;

        // Gemini is the primary image provider; image quotas are handled separately
        // from text quotas. Each configured Gemini image model is tried once.
        if (geminiApiKey) {
          const generated = await generateGeminiCareerVisual(
            item.prompt,
            item.caption,
            geminiApiKey,
            imageModels,
          );
          visual = generated.visual;
        }

        // Cloudflare does not depend on Gemini credentials and keeps image generation
        // available when Gemini expires, is rate-limited or an image model is down.
        if (!visual && cloudflareAccountId && cloudflareApiToken) {
          visual = await generateCloudflareCareerVisual(
            item.prompt,
            item.caption,
            cloudflareAccountId,
            cloudflareApiToken,
            cloudflareImageModel,
          );
        }

        if (visual) visuals.push(visual);
      }

      // If both generators are unavailable, the frontend automatically uses Commons.
      return json({ visuals });
    }

    const prompt = buildCareerPrompt(query, level, locationHint);

    // Tavily is the dedicated web-research provider. It is independent from both
    // text models, so a Tavily credential or service outage does not stop Gemini/Groq.
    let sources: { uri: string; title?: string; snippet?: string }[] = [];
    try {
      sources = await searchCareerSources(query, locationHint, tavilyApiKey);
    } catch (error) {
      console.warn("career-search: Tavily search failed; Gemini grounding will be attempted.", error);
    }

    let grounded = sources.length > 0;
    let parsedResult: Record<string, unknown> | null = null;
    let geminiFailure: unknown = null;

    // Gemini remains first for career intelligence. If Tavily cannot provide
    // evidence, request Gemini Search grounding as a separate research fallback.
    if (geminiApiKey) {
      const geminiModels = [geminiModel, "gemini-3.6-flash", "gemini-flash-latest", "gemini-3.5-flash-lite"]
        .filter((model, index, all) => model && all.indexOf(model) === index);
      for (const activeModel of geminiModels) {
        try {
          const researchPrompt = buildCareerResearchEvidence(prompt, sources);
          const gemini = await generateGeminiCareerResponse(
            researchPrompt,
            geminiApiKey,
            activeModel,
            sources.length === 0,
          );
          const parsed = parseCareerJson(gemini.text);
          if (parsed && typeof parsed.title === "string" && parsed.title.trim()) {
            parsedResult = parsed;
          }

          if (gemini.sources.length) {
            const seen = new Set(sources.map((source) => source.uri));
            for (const source of gemini.sources) {
              if (!seen.has(source.uri)) {
                sources.push(source);
                seen.add(source.uri);
              }
            }
          }
          grounded = sources.length > 0;
          if (parsedResult) break;
        } catch (error) {
          geminiFailure = error;
          console.warn(`career-search: Gemini text model [${activeModel}] failed; trying the next provider.`, error);
        }
      }
    }

    // Groq is the independent text-provider fallback. It can still respond when
    // Gemini is expired/rate-limited. Without research evidence it is instructed
    // to avoid fabricated current institutions, deadlines, fees and URLs.
    if (!parsedResult && groqApiKey) {
      try {
        const researchPrompt = buildCareerResearchEvidence(prompt, sources);
        const raw = await generateCareerResponse(researchPrompt, groqApiKey, groqModel);
        const parsed = parseCareerJson(raw);
        if (parsed && typeof parsed.title === "string" && parsed.title.trim()) {
          parsedResult = parsed;
        }
      } catch (error) {
        console.error("career-search: Groq fallback failed.", error);
      }
    }

    // Cloudflare Workers AI is the third text provider. It is independent
    // of Gemini/Groq and uses the same strict Career Center JSON schema.
    if (!parsedResult && cloudflareAccountId && cloudflareApiToken) {
      try {
        const researchPrompt = buildCareerResearchEvidence(prompt, sources);
        const raw = await generateCloudflareCareerResponse(
          researchPrompt,
          cloudflareAccountId,
          cloudflareApiToken,
          cloudflareTextModel,
        );
        const parsed = parseCareerJson(raw);
        if (parsed && typeof parsed.title === "string" && parsed.title.trim()) {
          parsedResult = parsed;
        }
      } catch (error) {
        console.error("career-search: Cloudflare text fallback failed.", error);
      }
    }

    if (!parsedResult) {
      if (!geminiApiKey && !groqApiKey) {
        console.error("career-search: neither GEMINI_API_KEY nor GROQ_API_KEY is configured.");
      } else if (geminiFailure) {
        console.error("career-search: both configured text-provider paths failed.");
      }
      return json(
        { error: "Dipa could not complete this career research right now. Please try again shortly." },
        503
      );
    }

    return json({
      result: sanitizeCareerValue(parsedResult),
      sources: sources.map(({ uri, title }) => ({ uri, title })),
      level,
      grounded,
    });
  } catch (err) {
    console.error("career-search unexpected error:", err);
    return json({ error: "Dipa could not complete this search right now. Please try again." }, 500);
  }
});
