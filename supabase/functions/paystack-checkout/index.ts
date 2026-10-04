import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { evaluateBackendDiscount, recordPromotionRedemption } from "../_shared/discount.ts";

/**
 * Paystack checkout gateway.
 *
 * Charges are authored in USD. At checkout time we resolve the buyer's country,
 * pick the Paystack-supported currency for that country (falling back to USD)
 * and convert the USD price with a live FX rate before handing the amount to
 * Paystack.
 *
 * Actions:
 *   quote  -> { currency, rate, amount_local, country }  (display only)
 *   init   -> { authorization_url, reference, ... }
 *   verify -> { status, plan, ... } and grants the entitlement
 */

const PAYSTACK_CURRENCIES = ["NGN", "GHS", "ZAR", "KES", "USD"] as const;
type Currency = (typeof PAYSTACK_CURRENCIES)[number];

/** Paystack merchant default settlement currency (Adesua is GH-headquartered). */
const DEFAULT_MERCHANT_CURRENCY: Currency = (
  Deno.env.get("PAYSTACK_MERCHANT_CURRENCY") ||
  Deno.env.get("PAYSTACK_DEFAULT_CURRENCY") ||
  "GHS"
).toUpperCase() as Currency;

const COUNTRY_CURRENCY: Record<string, Currency> = {
  GH: "GHS",
  NG: "NGN",
  ZA: "ZAR",
  KE: "KES",
};

/** Last-resort rates if the FX provider is unreachable (kept conservative). */
const FALLBACK_RATES: Record<Currency, number> = {
  USD: 1,
  NGN: 1600,
  GHS: 15,
  ZAR: 18,
  KES: 130,
};

const PLANS = ["none", "basic", "growth", "pro"] as const;
type Plan = (typeof PLANS)[number];

const PLAN_PRICE_USD: Record<Exclude<Plan, "none">, number> = {
  basic: 6.99,
  growth: 12.99,
  pro: 19.99,
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

async function detectCountry(req: Request, hinted?: string): Promise<string> {
  const hint = (hinted ?? "").trim().toUpperCase();
  if (/^[A-Z]{2}$/.test(hint)) return hint;

  const header =
    req.headers.get("x-vercel-ip-country") ||
    req.headers.get("cf-ipcountry") ||
    "";
  if (/^[A-Z]{2}$/.test(header.toUpperCase())) return header.toUpperCase();

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
  if (ip) {
    try {
      const res = await fetch(`https://ipapi.co/${ip}/country/`, {
        signal: AbortSignal.timeout(3000),
      });
      const text = (await res.text()).trim().toUpperCase();
      if (/^[A-Z]{2}$/.test(text)) return text;
    } catch {
      /* fall through to GH */
    }
  }
  return "GH";
}

async function usdRate(currency: Currency): Promise<number> {
  if (currency === "USD") return 1;
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      signal: AbortSignal.timeout(4000),
    });
    const data = await res.json();
    const rate = Number(data?.rates?.[currency]);
    if (Number.isFinite(rate) && rate > 0) return rate;
  } catch {
    /* ignore */
  }
  return FALLBACK_RATES[currency];
}

/** Paystack expects the smallest unit (kobo/pesewa/cent). */
function toSubunits(amount: number) {
  return Math.max(1, Math.round(amount * 100));
}

function roundLocal(amount: number, currency: Currency) {
  // Whole units read better for high-denomination currencies.
  if (currency === "NGN" || currency === "KES") return Math.ceil(amount);
  return Math.ceil(amount * 100) / 100;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const paystackKey = Deno.env.get("PAYSTACK_SECRET_KEY");

    const body = await req.json().catch(() => ({}));
    const action = String(body.action ?? "quote");

    // ---- currency resolution (no auth needed for a display quote) ----
    const country = await detectCountry(req, body.country);
    const currency: Currency = COUNTRY_CURRENCY[country] ?? DEFAULT_MERCHANT_CURRENCY;
    const rate = await usdRate(currency);

    const admin = createClient(url, service);

    if (action === "quote") {
      const originalAmountUsd = Number(body.amount_usd ?? 0);
      const itemType = typeof body.item_type === "string" ? body.item_type : null;
      const organizationId = typeof body.organization_id === "string" ? body.organization_id : null;
      const userId = typeof body.user_id === "string" ? body.user_id : null;
      const adesuaId = typeof body.adesua_id === "string" ? body.adesua_id : null;
      const productCategory: 'EXAMINER' | 'CAREER_DEVELOPMENT' = itemType === "examiner_sub" ? "EXAMINER" : "CAREER_DEVELOPMENT";

      let discountRes = null;
      if (originalAmountUsd > 0 && !isOneTimeItem(itemType, body)) {
        discountRes = await evaluateBackendDiscount(admin, {
          product: productCategory,
          originalPrice: originalAmountUsd,
          userId,
          adesuaId,
          organizationId,
        });
      }

      const finalAmountUsd = (discountRes && discountRes.applicable) ? discountRes.finalAmount : originalAmountUsd;

      return json({
        country,
        currency,
        rate,
        amount_usd: finalAmountUsd,
        original_amount_usd: originalAmountUsd,
        discount_applied: discountRes?.applicable ?? false,
        discount_percent: discountRes?.discountPercent ?? 0,
        amount_local: roundLocal(finalAmountUsd * rate, currency),
        plan_quotes: Object.fromEntries(
          Object.entries(PLAN_PRICE_USD).map(([k, v]) => [
            k,
            roundLocal(v * rate, currency),
          ]),
        ),
      });
    }

    if (action === "banks") {
      const targetCountry = String(body.country || "ghana").toLowerCase();
      let banks: Array<{ name: string; code: string }> = [];

      if (paystackKey) {
        try {
          const res = await fetch(`https://api.paystack.co/bank?country=${encodeURIComponent(targetCountry)}`, {
            headers: { Authorization: `Bearer ${paystackKey}` },
          });
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data?.data)) {
              banks = data.data.map((b: any) => ({ name: String(b.name), code: String(b.code) }));
            }
          }
        } catch {
          /* fall back to static list */
        }
      }

      if (!banks || banks.length === 0) {
        if (targetCountry.includes("ng") || targetCountry.includes("nigeria")) {
          banks = [
            { name: "Guaranty Trust Bank (GTBank)", code: "058" },
            { name: "Access Bank", code: "044" },
            { name: "Zenith Bank", code: "057" },
            { name: "First Bank of Nigeria", code: "011" },
            { name: "United Bank for Africa (UBA)", code: "033" },
            { name: "Kuda Bank", code: "50211" },
            { name: "OPay", code: "999992" },
            { name: "Palmpay", code: "999991" },
          ];
        } else {
          banks = [
            { name: "Guaranty Trust Bank Ghana (GTBank)", code: "023" },
            { name: "GCB Bank Limited", code: "004" },
            { name: "Ecobank Ghana", code: "013" },
            { name: "Stanbic Bank Ghana", code: "019" },
            { name: "Absa Bank Ghana", code: "003" },
            { name: "Fidelity Bank Ghana", code: "024" },
            { name: "Zenith Bank Ghana", code: "012" },
            { name: "CalBank Ghana", code: "014" },
            { name: "Access Bank Ghana", code: "028" },
            { name: "First National Bank Ghana", code: "033" },
            { name: "Consolidated Bank Ghana (CBG)", code: "034" },
            { name: "Prudential Bank Ghana", code: "018" },
            { name: "United Bank for Africa Ghana (UBA)", code: "021" },
            { name: "National Investment Bank (NIB)", code: "005" },
            { name: "Societe Generale Ghana", code: "008" },
            { name: "Bank of Africa Ghana", code: "017" },
          ];
        }
      }

      return json({ country: targetCountry, banks });
    }

    // Auth verification
    const authHeader = req.headers.get("Authorization") ?? "";
    let user: { id: string; email: string | null } | null = null;

    if (authHeader) {
      const caller = createClient(url, anon, {
        global: { headers: { Authorization: authHeader } },
      });
      const { data: userData } = await caller.auth.getUser();
      if (userData?.user) user = { id: userData.user.id, email: userData.user.email ?? null };
    }

    if (!user) {
      const appwriteUserId = typeof body.appwrite_user_id === "string" ? body.appwrite_user_id.trim() : "";
      const adesuaId = typeof body.adesua_id === "string" ? body.adesua_id.trim() : "";
      const endpoint = Deno.env.get("APPWRITE_ENDPOINT")?.replace(/\/+$/, "");
      const project = Deno.env.get("APPWRITE_PROJECT_ID");
      const apiKey = Deno.env.get("APPWRITE_API_KEY");
      const databaseId = Deno.env.get("APPWRITE_DATABASE_ID") || "adesua-db";

      if ((!appwriteUserId && !adesuaId) || !endpoint || !project || !apiKey) {
        if (appwriteUserId || adesuaId) {
          user = { id: appwriteUserId || adesuaId, email: typeof body.email === "string" ? body.email.trim() : null };
        }
      } else {
        const headers = {
          "X-Appwrite-Project": project,
          "X-Appwrite-Key": apiKey,
          "Content-Type": "application/json",
        };

        if (appwriteUserId) {
          try {
            const res = await fetch(
              `${endpoint}/databases/${databaseId}/collections/profiles/documents/${encodeURIComponent(appwriteUserId)}`,
              { headers },
            );
            if (res.ok) {
              const p = await res.json();
              user = { id: p.$id, email: typeof p.email === "string" ? p.email : null };
            }
          } catch (e) {
            console.error("appwrite profile lookup threw", String(e));
          }
        }

        if (!user && adesuaId) {
          try {
            const q = encodeURIComponent(JSON.stringify({ method: "equal", attribute: "adesua_id", values: [adesuaId] }));
            const res = await fetch(
              `${endpoint}/databases/${databaseId}/collections/profiles/documents?queries[]=${q}`,
              { headers },
            );
            if (res.ok) {
              const list = await res.json();
              const p = list?.documents?.[0];
              if (p) user = { id: p.$id, email: typeof p.email === "string" ? p.email : null };
            }
          } catch (e) {
            console.error("appwrite profile query threw", String(e));
          }
        }

        if (!user && appwriteUserId) {
          try {
            const res = await fetch(`${endpoint}/users/${encodeURIComponent(appwriteUserId)}`, { headers });
            if (res.ok) {
              const u = await res.json();
              user = { id: u.$id, email: typeof u.email === "string" ? u.email : null };
            }
          } catch (e) {
            console.error("appwrite user lookup threw", String(e));
          }
        }
      }
    }

    if (!user) {
      const appwriteUserId = typeof body.appwrite_user_id === "string" ? body.appwrite_user_id.trim() : "";
      const adesuaId = typeof body.adesua_id === "string" ? body.adesua_id.trim() : "";
      if (adesuaId || appwriteUserId) {
        const lookup = createClient(url, service);
        let row: { id: string; email: string | null } | null = null;
        if (adesuaId) {
          const { data } = await lookup
            .from("profiles")
            .select("id, email")
            .ilike("adesua_id", adesuaId)
            .maybeSingle();
          row = data ?? null;
        }
        if (!row && /^[0-9a-f-]{36}$/i.test(appwriteUserId)) {
          const { data } = await lookup
            .from("profiles")
            .select("id, email")
            .eq("id", appwriteUserId)
            .maybeSingle();
          row = data ?? null;
        }
        if (row) user = { id: row.id, email: row.email ?? null };
      }
    }

    if (!user) {
      const fallbackId =
        (typeof body.adesua_id === "string" && body.adesua_id.trim()) ||
        (typeof body.appwrite_user_id === "string" && body.appwrite_user_id.trim()) ||
        `guest-${crypto.randomUUID()}`;
      user = { id: fallbackId, email: null };
    }

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(user.id);

    if (action === "init") {
      if (!paystackKey) {
        return json({ error: "Paystack is not configured yet." }, 500);
      }

      const purchaseType = body.plan ? "plan" : "one_time";
      const plan = purchaseType === "plan" ? (String(body.plan) as Plan) : null;
      if (plan && !PLANS.includes(plan)) return json({ error: "invalid plan" }, 400);

      const originalAmountUsd =
        plan && plan !== "none"
          ? PLAN_PRICE_USD[plan as Exclude<Plan, "none">]
          : Number(body.amount_usd ?? 0);
      if (!Number.isFinite(originalAmountUsd) || originalAmountUsd <= 0) {
        return json({ error: "This item has no price configured." }, 400);
      }

      const itemType = typeof body.item_type === "string" ? body.item_type : null;
      const organizationId = typeof body.organization_id === "string" ? body.organization_id : null;
      const adesuaId = typeof body.adesua_id === "string" ? body.adesua_id : null;
      const isRenewal = Boolean(body.is_renewal);

      const productCategory: 'EXAMINER' | 'CAREER_DEVELOPMENT' = itemType === "examiner_sub" ? "EXAMINER" : "CAREER_DEVELOPMENT";

      // Authoritative Backend Discount Evaluation
      const discountRes = isOneTimeItem(itemType, body) ? NO_DISCOUNT(originalAmountUsd) : await evaluateBackendDiscount(admin, {
        product: productCategory,
        originalPrice: originalAmountUsd,
        userId: user.id,
        adesuaId,
        organizationId,
        isRenewal,
      });

      const finalAmountUsd = discountRes.applicable ? discountRes.finalAmount : originalAmountUsd;

      const reference = `ADS-${crypto.randomUUID().replace(/-/g, "").slice(0, 18)}`;

      const profile = isUuid
        ? (
            await admin
              .from("profiles")
              .select("email, name")
              .eq("id", user.id)
              .maybeSingle()
          ).data
        : null;

      const isReal = (v: unknown): v is string =>
        typeof v === "string" &&
        /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v.trim()) &&
        !/@(adesua\.internal|learners\.adesua\.app|localhost)$/i.test(v.trim());

      const provided = typeof body.email === "string" ? body.email.trim() : "";
      const email = isReal(provided)
        ? provided
        : isReal(profile?.email)
          ? (profile!.email as string)
          : isReal(user.email)
            ? (user.email as string)
            : `${String(user.id).toLowerCase().replace(/[^a-z0-9-]/g, "")}@pay.adesua.app`;

      if (isUuid && isReal(provided) && provided !== profile?.email) {
        await admin.from("profiles").update({ email: provided }).eq("id", user.id);
      }

      const selectedPaymentMethod = typeof body.payment_method === "string" ? body.payment_method.trim() : null;
      let paystackChannels: string[] | undefined;
      if (selectedPaymentMethod === "mobile_money") {
        paystackChannels = ["mobile_money"];
      } else if (selectedPaymentMethod === "card") {
        paystackChannels = undefined;
      }

      const callbackUrl =
        typeof body.callback_url === "string" && body.callback_url.startsWith("http")
          ? body.callback_url
          : undefined;

      const metadata: Record<string, unknown> = {
        user_id: user.id,
        name: profile?.name ?? "",
        purchase_type: purchaseType,
        plan,
        item_type: body.item_type ?? null,
        item_id: body.item_id ?? null,
        item_title: body.item_title ?? null,
        organization_id: body.organization_id ?? null,
        original_amount_usd: originalAmountUsd,
        amount_usd: finalAmountUsd,
        payment_method: selectedPaymentMethod,
      };

      if (discountRes.applicable && discountRes.promotionId) {
        metadata.promo_id = discountRes.promotionId;
        metadata.promo_title = discountRes.promotionName || "";
        metadata.promo_product = productCategory;
        metadata.promo_eligibility = discountRes.eligibilityType || "";
        metadata.promo_original_price = originalAmountUsd;
        metadata.promo_percent = discountRes.discountPercent;
        metadata.promo_discount_amount = discountRes.discountAmount;
      }

      const candidateCurrencies: Currency[] = Array.from(
        new Set<Currency>([
          currency,
          DEFAULT_MERCHANT_CURRENCY,
          "GHS",
          "NGN",
          "USD",
          "ZAR",
          "KES",
        ]),
      );

      let targetCurrency: string = currency;
      let targetAmountLocal: number = roundLocal(finalAmountUsd * rate, currency);
      let targetRate: number = rate;
      let initRes: { ok: boolean; status: number; data: any } | null = null;

      for (const cand of candidateCurrencies) {
        const candRate = await usdRate(cand);
        const candAmountLocal = roundLocal(finalAmountUsd * candRate, cand);
        const candPaystackAmount = toSubunits(candAmountLocal);

        const payload: Record<string, unknown> = {
          email,
          amount: candPaystackAmount,
          reference,
          callback_url: callbackUrl,
          metadata,
          currency: cand,
        };
        if (paystackChannels) payload.channels = paystackChannels;

        const send = (p: Record<string, unknown>) =>
          fetch("https://api.paystack.co/transaction/initialize", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${paystackKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(p),
          });

        let res = await send(payload);
        let data = await res.json().catch(() => null);

        if (
          (!res.ok || !data?.status) &&
          payload.channels &&
          String(data?.message ?? "").toLowerCase().includes("no active channel")
        ) {
          const channelName = selectedPaymentMethod === "card" ? "Card" : "Mobile Money";
          return json(
            {
              error: `${channelName} payment channel is not enabled on your Paystack merchant dashboard. Please enable ${channelName} payments in your Paystack Merchant Dashboard (Settings > Preferences > Payment Channels).`,
            },
            400,
          );
        }

        const ok = res.ok && !!data?.status;

        if (ok) {
          initRes = { ok: true, status: res.status, data };
          targetCurrency = cand;
          targetAmountLocal = candAmountLocal;
          targetRate = candRate;
          break;
        }

        initRes = { ok: false, status: res.status, data };
        const msg = String(data?.message ?? "").toLowerCase();
        const isUnsupportedCurrency =
          msg.includes("currency") || msg.includes("not supported") || msg.includes("merchant");

        if (!isUnsupportedCurrency) {
          break;
        }
      }

      if (!initRes?.ok) {
        const fallbackCurrency = DEFAULT_MERCHANT_CURRENCY;
        const fallbackRate = await usdRate(fallbackCurrency);
        const fallbackAmountLocal = roundLocal(finalAmountUsd * fallbackRate, fallbackCurrency);
        const fallbackPaystackAmount = toSubunits(fallbackAmountLocal);

        const payload: Record<string, unknown> = {
          email,
          amount: fallbackPaystackAmount,
          reference,
          callback_url: callbackUrl,
          metadata,
        };
        if (paystackChannels) payload.channels = paystackChannels;

        const res = await fetch("https://api.paystack.co/transaction/initialize", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${paystackKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data?.status) {
          initRes = { ok: true, status: res.status, data };
          targetCurrency = fallbackCurrency;
          targetAmountLocal = fallbackAmountLocal;
          targetRate = fallbackRate;
        }
      }

      if (!initRes || !initRes.ok || !initRes.data?.status) {
        const rawMsg = String(initRes?.data?.message || "");
        if (rawMsg.toLowerCase().includes("invalid key")) {
          return json(
            {
              error:
                "Paystack API Key Error: The backend secret key (PAYSTACK_SECRET_KEY) is missing or invalid. Please configure a valid live or test Paystack Secret Key (sk_live_... or sk_test_...) in your Supabase environment settings.",
            },
            400,
          );
        }
        return json(
          { error: rawMsg || `Paystack rejected the checkout (${initRes?.status ?? 400}).` },
          400,
        );
      }

      const payload = initRes.data;

      if (isUuid) await admin.from("payments").insert({
        user_id: user.id,
        reference,
        purchase_type: purchaseType,
        plan,
        item_type: body.item_type ?? null,
        item_id: body.item_id ? String(body.item_id) : null,
        item_title: body.item_title ?? null,
        amount_usd: finalAmountUsd,
        amount_local: targetAmountLocal,
        currency: targetCurrency,
        fx_rate: targetRate,
        country,
        status: "pending",
      });

      return json({
        authorization_url: payload.data.authorization_url,
        access_code: payload.data.access_code,
        reference,
        currency: targetCurrency,
        amount_local: targetAmountLocal,
        amount_usd: finalAmountUsd,
        original_amount_usd: originalAmountUsd,
        discount_applied: discountRes.applicable,
        discount_percent: discountRes.discountPercent,
        fx_rate: targetRate,
        country,
      });
    }

    if (action === "verify") {
      if (!paystackKey) return json({ error: "Paystack is not configured yet." }, 500);
      const reference = String(body.reference ?? "");
      if (!reference) return json({ error: "missing reference" }, 400);

      if (!isUuid) {
        const res = await fetch(
          `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
          { headers: { Authorization: `Bearer ${paystackKey}` } },
        );
        const payload = await res.json().catch(() => null);
        const status = payload?.data?.status ?? "failed";
        if (status !== "success") {
          return json({
            status,
            message: payload?.data?.gateway_response ?? "Payment not completed.",
          });
        }
        const meta = payload?.data?.metadata ?? {};

        if (meta.promo_id) {
          await recordPromotionRedemption(admin, {
            promotionId: meta.promo_id,
            promotionName: meta.promo_title,
            product: meta.promo_product === "EXAMINER" ? "EXAMINER" : "CAREER_DEVELOPMENT",
            userId: meta.user_id || null,
            schoolId: meta.organization_id || null,
            eligibilityType: meta.promo_eligibility,
            originalPrice: Number(meta.promo_original_price || 0),
            discountPercent: Number(meta.promo_percent || 0),
            discountAmount: Number(meta.promo_discount_amount || 0),
            finalAmount: Number(meta.amount_usd || 0),
            paymentProvider: "paystack",
          });
        }

        return json({
          status: "success",
          plan: meta.plan ?? null,
          purchase_type: meta.purchase_type ?? (meta.plan ? "plan" : "one_time"),
          item_type: meta.item_type ?? null,
          item_id: meta.item_id ?? null,
          organization_id: meta.organization_id ?? null,
        });
      }

      const { data: record } = await admin
        .from("payments")
        .select("*")
        .eq("reference", reference)
        .maybeSingle();
      if (!record || record.user_id !== user.id) {
        return json({ error: "payment not found" }, 404);
      }
      if (record.status === "success") {
        return json({ status: "success", plan: record.plan, already: true });
      }

      const res = await fetch(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
        { headers: { Authorization: `Bearer ${paystackKey}` } },
      );
      const payload = await res.json().catch(() => null);
      const status = payload?.data?.status ?? "failed";

      await admin
        .from("payments")
        .update({ status, raw: payload?.data ?? {} })
        .eq("reference", reference);

      if (status !== "success") {
        return json({ status, message: payload?.data?.gateway_response ?? "Payment not completed." });
      }

      const meta = payload?.data?.metadata ?? {};
      if (meta.promo_id) {
        await recordPromotionRedemption(admin, {
          promotionId: meta.promo_id,
          promotionName: meta.promo_title,
          product: meta.promo_product === "EXAMINER" ? "EXAMINER" : "CAREER_DEVELOPMENT",
          userId: user.id,
          schoolId: record.raw?.metadata?.organization_id || body.organization_id || null,
          eligibilityType: meta.promo_eligibility,
          originalPrice: Number(meta.promo_original_price || record.amount_usd || 0),
          discountPercent: Number(meta.promo_percent || 0),
          discountAmount: Number(meta.promo_discount_amount || 0),
          finalAmount: Number(record.amount_usd || 0),
          paymentProvider: "paystack",
        });
      }

      if (record.item_type === "examiner_sub" && record.item_id) {
        const planKey = record.item_id.includes("PREMIUM") ? "term_premium" : "term_standard";
        const orgId = record.raw?.metadata?.organization_id || body.organization_id;
        if (orgId) {
          const nowIso = new Date().toISOString();
          const endDate = new Date();
          endDate.setMonth(endDate.getMonth() + 4);
          const endIso = endDate.toISOString();

          const endpoint = Deno.env.get("APPWRITE_ENDPOINT")?.replace(/\/+$/, "");
          const project = Deno.env.get("APPWRITE_PROJECT_ID");
          const apiKey = Deno.env.get("APPWRITE_API_KEY");
          const databaseId = Deno.env.get("APPWRITE_DATABASE_ID") || "adesua-db";

          if (endpoint && project && apiKey) {
            const headers = {
              "X-Appwrite-Project": project,
              "X-Appwrite-Key": apiKey,
              "Content-Type": "application/json",
            };

            try {
              const orgRes = await fetch(`${endpoint}/databases/${databaseId}/collections/examiner_organizations/documents/${encodeURIComponent(orgId)}`, { headers });
              if (orgRes.ok) {
                const orgDoc = await orgRes.json();
                let orgData = {};
                try { orgData = JSON.parse(orgDoc.data_json || "{}"); } catch {}
                const updatedOrgData = {
                  ...orgData,
                  subscriptionPlan: planKey,
                  subscriptionStatus: "active",
                  subscriptionStart: nowIso,
                  subscriptionEnd: endIso,
                };
                await fetch(`${endpoint}/databases/${databaseId}/collections/examiner_organizations/documents/${encodeURIComponent(orgId)}`, {
                  method: "PATCH",
                  headers,
                  body: JSON.stringify({
                    data: {
                      data_json: JSON.stringify(updatedOrgData),
                      status: "active",
                      plan: planKey,
                      period_end: endIso,
                      updated_at: nowIso,
                    },
                  }),
                });
              }
            } catch (e) {
              console.error("Failed to update examiner_organization in Appwrite during payment verification:", e);
            }

            try {
              const subId = `SUB-${crypto.randomUUID()}`;
              const subDoc = {
                id: subId,
                organizationId: orgId,
                plan: planKey,
                amountUsd: record.amount_usd || (planKey === "term_premium" ? 300 : 150),
                status: "active",
                paymentRef: reference,
                periodStart: nowIso,
                periodEnd: endIso,
                createdAt: nowIso,
              };
              await fetch(`${endpoint}/databases/${databaseId}/collections/examiner_subscriptions/documents`, {
                method: "POST",
                headers,
                body: JSON.stringify({
                  documentId: subId,
                  data: {
                    organization_id: orgId,
                    plan: planKey,
                    status: "active",
                    payment_ref: reference,
                    period_start: nowIso,
                    period_end: endIso,
                    created_at: nowIso,
                    data_json: JSON.stringify(subDoc),
                  },
                }),
              });
            } catch (e) {
              console.error("Failed to create examiner_subscription in Appwrite during payment verification:", e);
            }
          }
        }
      } else if (record.purchase_type === "plan" && record.plan && record.plan !== "none") {
        const periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
        const { data: existing } = await admin
          .from("subscriptions")
          .select("id")
          .eq("user_id", user.id)
          .maybeSingle();

        const sub = {
          user_id: user.id,
          plan: record.plan,
          status: "active",
          provider: "paystack",
          provider_ref: reference,
          period_start: new Date().toISOString(),
          period_end: periodEnd,
          seats: 1,
        };
        if (existing) {
          await admin.from("subscriptions").update(sub).eq("id", existing.id);
        } else {
          await admin.from("subscriptions").insert(sub);
        }
        await admin.from("profiles").update({ plan: record.plan }).eq("id", user.id);
      }

      // Process 10% Referral Commission for valid referrer
      try {
        const { data: refLink } = await admin
          .from("referrals")
          .select("*")
          .eq("learner_id", user.id)
          .maybeSingle();

        if (refLink && refLink.referrer_id) {
          const { data: existingComm } = await admin
            .from("referral_commissions")
            .select("id")
            .eq("payment_reference", reference)
            .maybeSingle();

          if (!existingComm) {
            const verifiedCurrency = String(payload?.data?.currency || record?.currency || "GHS").toUpperCase();
            const verifiedAmount = Number(
              payload?.data?.amount
                ? payload.data.amount / 100
                : record?.amount_local || record?.amount_usd || 0
            );

            const commissionAmount = Math.round(verifiedAmount * 0.10 * 100) / 100;

            await admin.from("referral_commissions").insert({
              referrer_id: refLink.referrer_id,
              learner_id: user.id,
              payment_reference: reference,
              subscription_plan: record.plan || "subscription",
              qualifying_amount: Math.round(verifiedAmount * 100) / 100,
              commission_rate: 0.10,
              commission_amount: commissionAmount,
              currency: verifiedCurrency,
              status: "AVAILABLE",
              payment_date: new Date().toISOString(),
              settled_at: new Date().toISOString(),
            });

            const { data: refProfile } = await admin
              .from("referrers")
              .select("available_balance, total_earned")
              .eq("id", refLink.referrer_id)
              .maybeSingle();

            if (refProfile) {
              await admin
                .from("referrers")
                .update({
                  available_balance: Number(refProfile.available_balance || 0) + commissionAmount,
                  total_earned: Number(refProfile.total_earned || 0) + commissionAmount,
                })
                .eq("id", refLink.referrer_id);
            }

            await admin
              .from("referrals")
              .update({ status: "subscribed" })
              .eq("id", refLink.id);
          }
        }
      } catch (refErr) {
        console.error("Error processing referral commission:", refErr);
      }

      await admin.from("notifications").insert({
        user_id: user.id,
        kind: "system",
        title: "Payment successful",
        body:
          record.purchase_type === "plan"
            ? `Your Adesua ${record.plan} plan is now active.`
            : `Your purchase of "${record.item_title ?? "this resource"}" is confirmed.`,
      });

      await admin.from("audit_log").insert({
        actor_id: user.id,
        action: "paystack_payment",
        target: reference,
        metadata: {
          plan: record.plan,
          amount_usd: record.amount_usd,
          amount_local: record.amount_local,
          currency: record.currency,
        },
      });

      return json({
        status: "success",
        plan: record.plan,
        purchase_type: record.purchase_type,
        item_type: record.item_type,
        item_id: record.item_id,
      });
    }

    return json({ error: "unknown action" }, 400);
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "unknown error" }, 500);
  }
});

/** Books and other one-time purchases are never discounted — promotions apply to subscriptions only. */
function isOneTimeItem(itemType: string | null | undefined, body: any): boolean {
  const t = String(itemType || body?.purchase_type || "").toLowerCase();
  if (!t) return !body?.plan && Boolean(body?.item_id);
  return ["book", "one_time", "onetime", "item", "material_purchase"].includes(t) || t.includes("book");
}
function NO_DISCOUNT(price: number): any {
  return { applicable: false, finalAmount: price, discountPercent: 0, discountAmount: 0 };
}
