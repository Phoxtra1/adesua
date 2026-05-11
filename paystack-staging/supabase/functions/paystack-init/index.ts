// ──────────────────────────────────────────────────────────────────────────────
// paystack-init — currency-aware checkout initialiser
// ──────────────────────────────────────────────────────────────────────────────
// Pricing is ALWAYS quoted in USD on the UI. Conversion happens here, once,
// at checkout time. The Paystack payload carries exactly ONE currency and ONE
// amount. Never a mixed display string like "$59 - GHS 59".
//
// FX rates are fetched LIVE (exchangerate.host) and cached in memory per
// edge instance for 1 hour. If the live call fails, we fall back to a
// static USD_FX table so checkout never blocks.
// ──────────────────────────────────────────────────────────────────────────────
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const PAYSTACK_SECRET_KEY = Deno.env.get("PAYSTACK_SECRET_KEY")!;

// USD base prices — single source of truth.
const PLAN_USD: Record<string, { name: string; usd: number }> = {
  basic:   { name: "Basic",   usd: 29 },
  growth:  { name: "Growth",  usd: 59 },
  premium: { name: "Premium", usd: 89 },
};

type PaystackCurrency = "NGN" | "GHS" | "ZAR" | "KES" | "EGP" | "XOF" | "USD";
const PAYSTACK_SUPPORTED: PaystackCurrency[] = ["NGN", "GHS", "ZAR", "KES", "EGP", "XOF", "USD"];

// Expanded country → currency map (all Paystack-served regions).
const COUNTRY_TO_CURRENCY: Record<string, PaystackCurrency> = {
  NG: "NGN",
  GH: "GHS",
  ZA: "ZAR",
  KE: "KES",
  EG: "EGP",
  // West African CFA franc zone (XOF)
  CI: "XOF", SN: "XOF", BJ: "XOF", BF: "XOF",
  ML: "XOF", NE: "XOF", TG: "XOF", GW: "XOF",
};

// Static fallback FX (USD → X). Only used if the live API fails.
const USD_FX_FALLBACK: Record<PaystackCurrency, number> = {
  USD: 1, NGN: 1600, GHS: 15.5, ZAR: 18.4, KES: 129, EGP: 49, XOF: 605,
};

// ── Live FX cache (per edge instance) ──────────────────────────────────────
const FX_TTL_MS = 60 * 60 * 1000; // 1 hour
let fxCache: { rates: Record<string, number>; at: number } | null = null;

async function getRates(): Promise<{ rates: Record<string, number>; source: "live" | "fallback" }> {
  const now = Date.now();
  if (fxCache && now - fxCache.at < FX_TTL_MS) {
    return { rates: fxCache.rates, source: "live" };
  }
  try {
    const res = await fetch("https://api.exchangerate.host/latest?base=USD");
    if (!res.ok) throw new Error(`fx ${res.status}`);
    const json = await res.json();
    const rates = (json?.rates || {}) as Record<string, number>;
    if (!rates.NGN) throw new Error("fx payload missing currencies");
    fxCache = { rates, at: now };
    return { rates, source: "live" };
  } catch (e) {
    console.warn("[paystack-init] live FX failed, using static fallback", e);
    return { rates: USD_FX_FALLBACK as unknown as Record<string, number>, source: "fallback" };
  }
}

function resolveCurrency(country: string): PaystackCurrency {
  const c = COUNTRY_TO_CURRENCY[country?.toUpperCase?.() ?? ""];
  return c && PAYSTACK_SUPPORTED.includes(c) ? c : "USD";
}

async function convertUsdToSubunit(usd: number, currency: PaystackCurrency) {
  const { rates, source } = await getRates();
  const liveRate = rates[currency];
  const rate = liveRate ?? USD_FX_FALLBACK[currency] ?? 1;
  const amount = Math.round(usd * rate * 100);
  return { amount, rate, source: liveRate ? source : "fallback" as const };
}

async function detectCountryFromIp(ip: string | null): Promise<string> {
  if (!ip) return "US";
  try {
    const res = await fetch(`https://ipapi.co/${ip}/json/`);
    if (!res.ok) throw new Error(`ipapi ${res.status}`);
    const j = await res.json();
    return (j?.country_code || "US").toUpperCase();
  } catch (e) {
    console.warn("[paystack-init] ip lookup failed", e);
    return "US";
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    if (!PAYSTACK_SECRET_KEY) throw new Error("PAYSTACK_SECRET_KEY is not configured");

    const body = await req.json();
    const planId: string = body.plan_id || body.plan;
    const email: string = body.email;
    const userId: string | null = body.user_id ?? null;
    const callbackUrl: string = body.callback_url;
    const explicitCountry: string | undefined = body.country; // optional override

    const plan = PLAN_USD[planId];
    if (!plan) throw new Error(`Unknown plan: ${planId}`);
    if (!email?.includes("@")) throw new Error("Valid email required");

    // ── Country detection ───────────────────────────────────────────────────
    const fwd = req.headers.get("x-forwarded-for") || "";
    const ip = fwd.split(",")[0].trim() || req.headers.get("cf-connecting-ip");
    const country = (explicitCountry || (await detectCountryFromIp(ip))).toUpperCase();

    // ── Currency resolution + LIVE conversion ───────────────────────────────
    const currency = resolveCurrency(country);
    const { amount, rate, source } = await convertUsdToSubunit(plan.usd, currency);

    console.log("[paystack-init] resolved", {
      planId, usd: plan.usd, country, currency, rate, source,
      amountSubunit: amount, amountMajor: amount / 100,
    });

    // ── Clean Paystack payload — ONE currency, ONE amount ───────────────────
    const payload = {
      email,
      amount,            // integer, smallest unit
      currency,          // single ISO code
      callback_url: callbackUrl,
      metadata: {
        plan_id: planId,
        plan_name: plan.name,
        usd_price: plan.usd,
        country,
        fx_rate: rate,
        fx_source: source,
        user_id: userId,
      },
    };

    console.log("[paystack-init] payload", payload);

    const psRes = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const psJson = await psRes.json();
    if (!psRes.ok || !psJson?.status) {
      throw new Error(psJson?.message || `Paystack init failed (${psRes.status})`);
    }

    return new Response(
      JSON.stringify({
        authorization_url: psJson.data.authorization_url,
        reference: psJson.data.reference,
        currency,
        amount,
        country,
        fx_rate: rate,
        fx_source: source,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e: any) {
    console.error("[paystack-init] error", e);
    return new Response(JSON.stringify({ error: e.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
