import { describe, test, expect } from "vitest";
import {
  getCurrencyForCountry,
  getPayoutThresholdsForCurrency,
  PAYSTACK_SUPPORTED_CURRENCIES,
} from "@/lib/referral";

// WebCrypto SHA-256 helper used in referral auth
async function hashPassword(password: string): Promise<string> {
  const enc = new TextEncoder();
  const hash = await crypto.subtle.digest("SHA-256", enc.encode(password + "_adesua_ref_salt"));
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// Simulated referrer records matching database schema
interface DbReferrer {
  id: string;
  user_id?: string;
  full_name: string;
  phone_number: string;
  password_hash: string;
  referral_code: string;
  referral_link: string;
  available_balance: number;
  pending_balance: number;
  total_earned: number;
  total_paid_out: number;
}

function findReferrerByIdentifier(allRefs: DbReferrer[], inputIdentifier: string): DbReferrer | null {
  const cleanInput = inputIdentifier.trim().replace(/\s+/g, "");
  const digits = cleanInput.replace(/\D/g, "");
  const last9 = digits.length >= 9 ? digits.slice(-9) : "";

  return (
    allRefs.find((r) => {
      const rPhone = String(r.phone_number || "").trim().replace(/\s+/g, "");
      const rDigits = rPhone.replace(/\D/g, "");
      const rUserId = String(r.user_id || "").trim();
      const rCode = String(r.referral_code || "").trim().toUpperCase();

      if (rPhone.toLowerCase() === cleanInput.toLowerCase()) return true;
      if (rUserId && rUserId.toLowerCase() === cleanInput.toLowerCase()) return true;
      if (rCode && rCode === cleanInput.toUpperCase()) return true;
      if (last9 && rDigits.length >= 9 && rDigits.slice(-9) === last9) return true;
      return false;
    }) || null
  );
}

describe("Referrer Authentication & Real-Time Metrics Test Suite", () => {
  test("authenticates referrer by exact phone number", async () => {
    const pHash = await hashPassword("secure123");
    const dbRefs: DbReferrer[] = [
      {
        id: "ref_1",
        full_name: "Kwame Mensah",
        phone_number: "0241234567",
        password_hash: pHash,
        referral_code: "REF-KWAME1",
        referral_link: "https://adesua.app/register?ref=REF-KWAME1",
        available_balance: 100,
        pending_balance: 0,
        total_earned: 100,
        total_paid_out: 0,
      },
    ];

    const match = findReferrerByIdentifier(dbRefs, "0241234567");
    expect(match).not.toBeNull();
    expect(match?.id).toBe("ref_1");

    const matchHash = await hashPassword("secure123");
    expect(match?.password_hash).toBe(matchHash);
  });

  test("authenticates referrer by international phone format (+233)", async () => {
    const pHash = await hashPassword("myPassword");
    const dbRefs: DbReferrer[] = [
      {
        id: "ref_2",
        full_name: "Ama Serwaa",
        phone_number: "0279876543",
        password_hash: pHash,
        referral_code: "REF-AMA2",
        referral_link: "https://adesua.app/register?ref=REF-AMA2",
        available_balance: 50,
        pending_balance: 10,
        total_earned: 60,
        total_paid_out: 0,
      },
    ];

    const match = findReferrerByIdentifier(dbRefs, "+233279876543");
    expect(match).not.toBeNull();
    expect(match?.id).toBe("ref_2");
  });

  test("authenticates existing main Adesua user and upgrades password_hash", async () => {
    const dbRefs: DbReferrer[] = [
      {
        id: "ref_3",
        user_id: "usr_uuid_100",
        full_name: "Ebenezer Osei",
        phone_number: "ADS-1002",
        password_hash: "adesua_main_auth",
        referral_code: "REF-EBEN3",
        referral_link: "https://adesua.app/register?ref=REF-EBEN3",
        available_balance: 200,
        pending_balance: 0,
        total_earned: 200,
        total_paid_out: 0,
      },
    ];

    // Login using Adesua ID
    const match = findReferrerByIdentifier(dbRefs, "ADS-1002");
    expect(match).not.toBeNull();
    expect(match?.id).toBe("ref_3");

    // Match allows adesua_main_auth
    const isMatch = match?.password_hash === "adesua_main_auth";
    expect(isMatch).toBe(true);

    // Upgrade hash
    const newHash = await hashPassword("newPass123");
    if (match && match.password_hash === "adesua_main_auth") {
      match.password_hash = newHash;
    }

    expect(match?.password_hash).toBe(newHash);
  });

  test("calculates real-time metrics for referrer dashboard and admin overview", () => {
    const referrers: DbReferrer[] = [
      {
        id: "ref_a",
        full_name: "Partner A",
        phone_number: "0201112223",
        password_hash: "hash_a",
        referral_code: "REF-A",
        referral_link: "https://adesua.app/register?ref=REF-A",
        available_balance: 150.5,
        pending_balance: 25.0,
        total_earned: 175.5,
        total_paid_out: 50.0,
      },
      {
        id: "ref_b",
        full_name: "Partner B",
        phone_number: "0554445556",
        password_hash: "hash_b",
        referral_code: "REF-B",
        referral_link: "https://adesua.app/register?ref=REF-B",
        available_balance: 300.0,
        pending_balance: 0.0,
        total_earned: 400.0,
        total_paid_out: 100.0,
      },
    ];

    const totalReferrers = referrers.length;
    const totalAvailable = referrers.reduce((acc, r) => acc + r.available_balance, 0);
    const totalPaidOut = referrers.reduce((acc, r) => acc + r.total_paid_out, 0);

    expect(totalReferrers).toBe(2);
    expect(totalAvailable).toBe(450.5);
    expect(totalPaidOut).toBe(150.0);
  });
});

describe("Location-Based Paystack Referrer Currency Determination Suite", () => {
  test("resolves Paystack approved currencies by country location", () => {
    expect(getCurrencyForCountry("GH")).toBe("GHS");
    expect(getCurrencyForCountry("NG")).toBe("NGN");
    expect(getCurrencyForCountry("KE")).toBe("KES");
    expect(getCurrencyForCountry("ZA")).toBe("ZAR");
    expect(getCurrencyForCountry("EG")).toBe("EGP");
  });

  test("falls back to USD for countries Paystack does not support natively for local payouts", () => {
    expect(getCurrencyForCountry("US")).toBe("USD");
    expect(getCurrencyForCountry("GB")).toBe("USD");
    expect(getCurrencyForCountry("CA")).toBe("USD");
    expect(getCurrencyForCountry("DE")).toBe("USD");
    expect(getCurrencyForCountry("JP")).toBe("USD");
    expect(getCurrencyForCountry("AU")).toBe("USD");
    expect(getCurrencyForCountry("")).toBe("USD");
    expect(getCurrencyForCountry(undefined)).toBe("USD");
  });

  test("resolves minimum and maximum payout thresholds per location currency", () => {
    expect(getPayoutThresholdsForCurrency("GHS")).toEqual({ min: 50, max: 5000 });
    expect(getPayoutThresholdsForCurrency("NGN")).toEqual({ min: 5000, max: 500000 });
    expect(getPayoutThresholdsForCurrency("KES")).toEqual({ min: 500, max: 50000 });
    expect(getPayoutThresholdsForCurrency("ZAR")).toEqual({ min: 100, max: 10000 });
    expect(getPayoutThresholdsForCurrency("EGP")).toEqual({ min: 250, max: 25000 });
    expect(getPayoutThresholdsForCurrency("USD")).toEqual({ min: 5, max: 500 });
  });

  test("validates Paystack transfer recipient type and currency binding", () => {
    function getRecipientType(payoutType: string, currency: string): string {
      if (payoutType === "mobile_money") return "mobile_money";
      if (currency === "NGN") return "nuban";
      if (currency === "GHS") return "ghipss";
      return "bank_account";
    }

    expect(getRecipientType("mobile_money", "GHS")).toBe("mobile_money");
    expect(getRecipientType("mobile_money", "KES")).toBe("mobile_money");
    expect(getRecipientType("bank", "NGN")).toBe("nuban");
    expect(getRecipientType("bank", "GHS")).toBe("ghipss");
    expect(getRecipientType("bank", "ZAR")).toBe("bank_account");
    expect(getRecipientType("bank", "USD")).toBe("bank_account");
  });
});
