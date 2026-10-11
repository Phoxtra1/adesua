import { callAdminFn } from "@/lib/edgeFn";

/**
 * Adesua Referral Utility Module
 * Handles referral code URL capture, referral attribution,
 * and communication with the referral-api Deno Edge Function.
 */

export interface ReferrerProfile {
  id: string;
  full_name: string;
  phone_number: string;
  referral_code: string;
  referral_link: string;
  pending_balance: number;
  available_balance: number;
  reserved_balance?: number;
  total_earned: number;
  total_paid_out: number;
  has_passkey: boolean;
}

export interface PayoutDetails {
  payout_type: "mobile_money" | "bank";
  account_name: string;
  account_number: string;
  bank_or_network_code: string;
  bank_or_network_name: string;
  currency?: string;
  country?: string;
  is_verified?: boolean;
}

export const PAYSTACK_SUPPORTED_CURRENCIES: Record<
  string,
  { code: string; name: string; symbol: string; minPayout: number; maxPayout: number }
> = {
  GH: { code: "GHS", name: "Ghanaian Cedi", symbol: "GHS", minPayout: 50, maxPayout: 5000 },
  NG: { code: "NGN", name: "Nigerian Naira", symbol: "₦", minPayout: 5000, maxPayout: 500000 },
  KE: { code: "KES", name: "Kenyan Shilling", symbol: "KSh", minPayout: 500, maxPayout: 50000 },
  ZA: { code: "ZAR", name: "South African Rand", symbol: "R", minPayout: 100, maxPayout: 10000 },
  EG: { code: "EGP", name: "Egyptian Pound", symbol: "E£", minPayout: 250, maxPayout: 25000 },
  US: { code: "USD", name: "US Dollar (Fallback)", symbol: "$", minPayout: 5, maxPayout: 500 },
};

/**
 * Resolves the Paystack-approved payout currency for a given country code.
 * Falls back to USD for countries that Paystack does not support locally.
 */
export function getCurrencyForCountry(countryCode?: string): string {
  if (!countryCode) return "USD";
  const clean = countryCode.trim().toUpperCase();
  return PAYSTACK_SUPPORTED_CURRENCIES[clean]?.code || "USD";
}

/**
 * Resolves the minimum and maximum payout thresholds for a specific currency.
 */
export function getPayoutThresholdsForCurrency(currency?: string): { min: number; max: number } {
  const clean = (currency || "USD").trim().toUpperCase();
  const entry = Object.values(PAYSTACK_SUPPORTED_CURRENCIES).find((c) => c.code === clean);
  return {
    min: entry?.minPayout || 5,
    max: entry?.maxPayout || 500000,
  };
}

export interface CommissionRecord {
  id: string;
  payment_reference: string;
  subscription_plan: string;
  qualifying_amount: number;
  commission_amount: number;
  currency: string;
  status: string;
  payment_date: string;
  earned_at?: string;
  commission_reference?: string;
}

export interface WithdrawalRecord {
  id: string;
  withdrawal_reference: string;
  amount: number;
  currency: string;
  payout_type: string;
  account_name: string;
  account_number: string;
  bank_or_network_name: string;
  status: "pending" | "processing" | "successful" | "failed" | "reversed";
  failure_reason?: string;
  requested_at: string;
  completed_at?: string;
}

const STORAGE_KEY = "adesua_ref_code";

/**
 * Captures `?ref=CODE` or `?referral=CODE` from the current URL and persists it in local storage.
 */
export function captureReferralParam(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("ref") || params.get("referral");
    if (code && code.trim().length > 0) {
      const cleanCode = code.trim().toUpperCase();
      localStorage.setItem(STORAGE_KEY, cleanCode);
      return cleanCode;
    }
  } catch (err) {
    console.error("Failed to capture referral param:", err);
  }
  return localStorage.getItem(STORAGE_KEY);
}

export function getStoredReferralCode(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/**
 * Runs a referral action on the server. The shared transport tries the managed
 * runtime first and the self-hosted function second, so referrer sign-ups keep
 * working whichever one is currently deployed.
 */
export async function callReferralApi(action: string, payload: Record<string, any> = {}) {
  const body = { action, ...payload, origin: window.location.origin };
  const data = await callAdminFn<any>("referral-api", body);
  if (data?.error) throw new Error(data.error);
  return data;
}

/**
 * Automatically attributes a newly registered learner to the stored referrer.
 */
export async function linkLearnerReferral(learnerId: string) {
  const code = getStoredReferralCode();
  if (!code || !learnerId) return;

  try {
    await callReferralApi("link-learner-referral", {
      learner_id: learnerId,
      referral_code: code,
    });
  } catch (err) {
    console.warn("Learner referral linkage notice:", err);
  }
}

/**
 * Gets or automatically creates a referrer record tied to the main Adesua user profile.
 */
export async function getOrCreateReferrerForUser(userId: string, fullName: string, adesuaId?: string): Promise<ReferrerProfile> {
  const res = await callReferralApi("get-or-create-referrer", {
    user_id: userId,
    full_name: fullName,
    adesua_id: adesuaId,
  });
  return res.referrer;
}
