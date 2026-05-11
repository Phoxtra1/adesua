// ──────────────────────────────────────────────────────────────────────────────
// Paystack currency intelligence
// ──────────────────────────────────────────────────────────────────────────────
// UI ALWAYS shows USD. This module is used at CHECKOUT time only:
//   1. Detect user country (ISO-2)
//   2. Map country → local currency
//   3. If Paystack supports that currency → convert USD → local
//   4. Otherwise → fall back to USD
//
// Returns ONE currency + ONE amount. Never a mixed string.
// ──────────────────────────────────────────────────────────────────────────────

export type PaystackCurrency = "NGN" | "GHS" | "ZAR" | "KES" | "USD";

// Paystack-supported currencies (as of 2026). Keep in sync with
// https://paystack.com/docs/payments/multicurrency
export const PAYSTACK_SUPPORTED: PaystackCurrency[] = [
  "NGN",
  "GHS",
  "ZAR",
  "KES",
  "USD",
];

// Country (ISO-2) → local currency mapping for Paystack-supported regions.
const COUNTRY_TO_CURRENCY: Record<string, PaystackCurrency> = {
  NG: "NGN",
  GH: "GHS",
  ZA: "ZAR",
  KE: "KES",
};

// Static fallback FX table (USD → X). Replace with a live FX call when needed.
// All values are "1 USD = N units of local currency".
const USD_FX: Record<PaystackCurrency, number> = {
  USD: 1,
  NGN: 1600,
  GHS: 15.5,
  ZAR: 18.4,
  KES: 129,
};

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
 * Convert USD → target currency using the static FX table.
 * Returns the integer amount in the smallest currency unit (kobo / pesewa /
 * cents) — Paystack expects the amount in the smallest unit.
 */
export function convertUsdToSubunit(usd: number, currency: PaystackCurrency): number {
  const rate = USD_FX[currency] ?? 1;
  const major = usd * rate;
  return Math.round(major * 100); // *100 for kobo / pesewa / cents
}

export interface CheckoutAmount {
  country: string;
  currency: PaystackCurrency;
  amount: number;     // smallest unit, ready for Paystack
  displayMajor: number; // human-readable amount in target currency
  usd: number;        // original USD price
}

/** End-to-end: detect → resolve → convert. Pure server-side helper. */
export async function buildCheckoutAmount(usdPrice: number, opts?: { country?: string }): Promise<CheckoutAmount> {
  const country = opts?.country ?? (await detectCountry());
  const currency = resolveCurrency(country);
  const amount = convertUsdToSubunit(usdPrice, currency);
  const displayMajor = amount / 100;

  console.log("[currency] checkout resolution", {
    country,
    usd: usdPrice,
    currency,
    displayMajor,
    amountSubunit: amount,
  });

  return { country, currency, amount, displayMajor, usd: usdPrice };
}
