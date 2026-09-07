import { appwrite } from "@/lib/appwrite";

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
  is_verified?: boolean;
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
 * Invokes the `referral-api` Supabase Edge Function securely.
 */
export async function callReferralApi(action: string, payload: Record<string, any> = {}) {
  const body = { action, ...payload, origin: window.location.origin };

  let data: any = null, error: any = null;
      try {
        const res = await appwrite.functions.createExecution("referral-api", JSON.stringify(body));
        data = res.responseBody ? JSON.parse(res.responseBody) : {};
      } catch (err: any) {
        error = err;
      };

  if (error) {
    throw new Error(error.message || "Referral server communication failed.");
  }

  if (data?.error) {
    throw new Error(data.error);
  }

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
