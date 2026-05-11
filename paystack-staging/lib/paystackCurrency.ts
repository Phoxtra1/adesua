// ──────────────────────────────────────────────────────────────────────────────
// Paystack currency intelligence (client-side helper)
// ──────────────────────────────────────────────────────────────────────────────
// UI ALWAYS shows USD. This module is used at CHECKOUT time only:
//   1. Detect user country (ISO-2)
//   2. Map country → local currency
//   3. If Paystack supports that currency → convert USD → local using LIVE FX
//      (with in-memory cache + static fallback)
//   4. Otherwise → fall back to USD
//
// Returns ONE currency + ONE amount. Never a mixed string.
// ──────────────────────────────────────────────────────────────────────────────

export type PaystackCurrency = "NGN" | "GHS" | "ZAR" | "KES" | "USD" | "EGP" | "XOF" | "CIV";

// Paystack-supported settlement currencies (2026).
// Keep in sync with https://paystack.com/docs/payments/multicurrency
export const PAYSTACK_SUPPORTED: PaystackCurrency[] = [
  "NGN", // Nigeria
  "GHS", // Ghana
  "ZAR", // South Africa
  "KES", // Kenya
  "EGP", // Egypt
  "XOF", // West African CFA franc (Côte d'Ivoire, Senegal, Benin, etc.)
  "USD", // International fallback
];

// Country (ISO-2) → local currency mapping.
// Expanded to cover every Paystack-served region. Anything not listed here
// falls back to USD automatically (still chargeable on Paystack).
export const COUNTRY_TO_CURRENCY: Record<string, PaystackCurrency> = {
  // Direct Paystack markets
  NG: "NGN",
  GH: "GHS",
  ZA: "ZAR",
  KE: "KES",
  EG: "EGP",

  // West African CFA franc zone (XOF) — Paystack Côte d'Ivoire
  CI: "XOF", // Côte d'Ivoire
  SN: "XOF", // Senegal
  BJ: "XOF", // Benin
  BF: "XOF", // Burkina Faso
  ML: "XOF", // Mali
  NE: "XOF", // Niger
  TG: "XOF", // Togo
  GW: "XOF", // Guinea-Bissau
};

// Static fallback FX table (USD → X). Used only when the live API fails.
const USD_FX_FALLBACK: Record<PaystackCurrency, number> = {
  USD: 1,
  NGN: 1600,
  GHS: 15.5,
  ZAR: 18.4,
  KES: 129,
  EGP: 49,
  XOF: 605,
  CIV: 605,
};

// In-memory cache for live FX rates (client-side only).
const FX_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
let fxCache: { rates: Record<string, number>; fetchedAt: number } | null = null;

/** Fetch live USD-base FX rates from a free public API, with cache. */
export async function getLiveRates(): Promise<Record<string, number>> {
  const now = Date.now();
  if (fxCache && now - fxCache.fetchedAt < FX_CACHE_TTL_MS) {
    return fxCache.rates;
  }
  try {
    // exchangerate.host is free, no key required, USD base.
    const res = await fetch("https://api.exchangerate.host/latest?base=USD", { cache: "no-store" });
    if (!res.ok) throw new Error(`fx ${res.status}`);
    const json = await res.json();
    const rates = (json?.rates || {}) as Record<string, number>;
    if (!rates.NGN) throw new Error("fx payload missing currencies");
    fxCache = { rates, fetchedAt: now };
    return rates;
  } catch (e) {
    console.warn("[currency] live FX failed, using static fallback", e);
    return USD_FX_FALLBACK as unknown as Record<string, number>;
  }
}

/** Detect the visitor's country (ISO-2) from a free public IP API. */
export async function detectCountry(): Promise<string> {
  try {
    const res = await fetch("https://ipapi.co/json/", { cache: "no-store" });
    if (!res.ok) throw new Error(`ipapi ${res.status}`);
    const json = await res.json();
    const cc = (json?.country_code || json?.country || "").toString().toUpperCase();
    return cc || "US";
  } catch (e) {
    console.warn("[currency] country detection failed, defaulting to US", e);
    return "US";
  }
}

/** Resolve the Paystack currency to charge in for a given country code. */
export function resolveCurrency(countryCode: string): PaystackCurrency {
  const mapped = COUNTRY_TO_CURRENCY[countryCode?.toUpperCase?.() ?? ""];
  if (mapped && PAYSTACK_SUPPORTED.includes(mapped)) return mapped;
  return "USD"; // safe fallback — Paystack always supports USD
}

/**
 * Convert USD → target currency using live rates (cached) with static fallback.
 * Returns the integer amount in the smallest currency unit (kobo / pesewa /
 * cents) — Paystack expects the amount in the smallest unit.
 */
export async function convertUsdToSubunit(usd: number, currency: PaystackCurrency): Promise<number> {
  const rates = await getLiveRates();
  const rate = rates[currency] ?? USD_FX_FALLBACK[currency] ?? 1;
  const major = usd * rate;
  return Math.round(major * 100); // *100 for kobo / pesewa / cents
}

export interface CheckoutAmount {
  country: string;
  currency: PaystackCurrency;
  amount: number;       // smallest unit, ready for Paystack
  displayMajor: number; // human-readable amount in target currency
  usd: number;          // original USD price
  rate: number;         // FX rate used (USD → currency)
  source: "live" | "fallback";
}

/** End-to-end: detect → resolve → convert. */
export async function buildCheckoutAmount(
  usdPrice: number,
  opts?: { country?: string },
): Promise<CheckoutAmount> {
  const country = opts?.country ?? (await detectCountry());
  const currency = resolveCurrency(country);
  const rates = await getLiveRates();
  const liveRate = rates[currency];
  const rate = liveRate ?? USD_FX_FALLBACK[currency] ?? 1;
  const source: "live" | "fallback" = liveRate ? "live" : "fallback";
  const amount = Math.round(usdPrice * rate * 100);
  const displayMajor = amount / 100;

  console.log("[currency] checkout resolution", {
    country, usd: usdPrice, currency, rate, source, displayMajor, amountSubunit: amount,
  });

  return { country, currency, amount, displayMajor, usd: usdPrice, rate, source };
}
