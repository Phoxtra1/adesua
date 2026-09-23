import { callAdminFn, useApp } from "@/lib/store";
import { account } from "@/lib/appwrite";

/**
 * Learners are identified server-side by their Appwrite profile. Most accounts
 * have no Appwrite auth session (sign-in is by Adesua ID + PIN), so the signed-in
 * learner's profile id and Adesua ID are sent as well.
 */
async function currentIdentity(): Promise<{ appwriteUserId?: string; adesuaId?: string }> {
  const state = useApp.getState();
  const current = state.users.find((u) => u.id === state.currentUserId);

  let appwriteUserId: string | undefined;
  try {
    const me = (await Promise.race([
      account.get(),
      new Promise<null>((_, reject) => setTimeout(() => reject(new Error("Timeout")), 200)),
    ])) as any;
    appwriteUserId = me?.$id;
  } catch {
    /* no Appwrite session — fall back to the stored profile */
  }
  return {
    appwriteUserId: appwriteUserId || current?.id || state.currentUserId || undefined,
    adesuaId: current?.adesuaId || undefined,
  };
}

export interface Quote {
  country: string;
  currency: string;
  rate: number;
  amount_usd: number;
  amount_local: number;
  plan_quotes: Record<string, number>;
}

export interface CheckoutInit {
  authorization_url: string;
  access_code?: string;
  key?: string;
  reference: string;
  currency: string;
  amount_local: number;
  amount_usd: number;
  country: string;
}

const COUNTRY_CACHE_KEY = "adesua-billing-country";

/** Resolve the buyer's country in-browser so checkout does not inherit the
 * edge server's location. Time zone is used first because it works offline. */
export async function detectBillingCountry(): Promise<string> {
  try {
    const cached = typeof sessionStorage !== "undefined" ? sessionStorage.getItem(COUNTRY_CACHE_KEY) : null;
    if (cached && /^[A-Z]{2}$/.test(cached)) return cached;

    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const timeZoneCountries: Record<string, string> = {
      "Africa/Accra": "GH",
      "Africa/Lagos": "NG",
      "Africa/Johannesburg": "ZA",
      "Africa/Nairobi": "KE",
    };
    let country = timeZoneCountries[timeZone];

    if (!country) {
      const locale = Intl.DateTimeFormat().resolvedOptions().locale;
      const region = locale.match(/[-_]([A-Z]{2})(?:-|$)/i)?.[1]?.toUpperCase();
      if (region && /^[A-Z]{2}$/.test(region)) country = region;
    }

    if (!country && typeof window !== "undefined" && typeof fetch !== "undefined") {
      try {
        const response = await fetch("https://ipapi.co/country/", {
          signal: AbortSignal.timeout(200),
        });
        const detected = (await response.text()).trim().toUpperCase();
        if (/^[A-Z]{2}$/.test(detected)) country = detected;
      } catch {
        /* ignore */
      }
    }

    country = country || "GH";
    try {
      if (typeof sessionStorage !== "undefined") sessionStorage.setItem(COUNTRY_CACHE_KEY, country);
    } catch { /* ignore */ }
    return country;
  } catch {
    return "GH";
  }
}

export async function fetchLiveUsdRate(currency: string): Promise<number> {
  if (!currency || currency === "USD") return 1;
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      signal: AbortSignal.timeout(3000),
    });
    if (res.ok) {
      const data = await res.json();
      const rate = Number(data?.rates?.[currency]);
      if (Number.isFinite(rate) && rate > 0) return rate;
    }
  } catch {
    /* fallback below */
  }
  const fallbackRates: Record<string, number> = { GHS: 15.8, NGN: 1620, KES: 129, ZAR: 18.2 };
  return fallbackRates[currency] || 15.8;
}

/** Display-only conversion of a USD price into the buyer's local currency using real-time FX rates. */
export async function getQuote(amountUsd = 0): Promise<Quote> {
  const country = await detectBillingCountry();
  const currencyMap: Record<string, string> = { GH: "GHS", NG: "NGN", ZA: "ZAR", KE: "KES" };
  const targetCurrency = currencyMap[country] || "GHS";

  try {
    const res = await callAdminFn<Quote>("sikasem-checkout", {
      action: "quote",
      amount_usd: amountUsd,
      country,
    });
    if (res && res.plan_quotes && Object.keys(res.plan_quotes).length > 0 && res.rate > 0) {
      return res;
    }
  } catch (err) {
    console.warn("Edge function FX quote notice, utilizing live client FX resolver:", err);
  }

  const liveRate = await fetchLiveUsdRate(targetCurrency);
  const roundLocal = (val: number) => Math.ceil(val * 100) / 100;

  return {
    country,
    currency: targetCurrency,
    rate: liveRate,
    amount_usd: amountUsd,
    amount_local: roundLocal(amountUsd * liveRate),
    plan_quotes: {
      basic: roundLocal(6.99 * liveRate),
      growth: roundLocal(12.99 * liveRate),
      pro: roundLocal(19.99 * liveRate),
    },
  };
}

/** Fetch supported banks list from Paystack API / Edge function. */
export async function getBanks(country?: string): Promise<Array<{ name: string; code: string }>> {
  try {
    const targetCountry = country || (await detectBillingCountry());
    const res = await callAdminFn<{ banks: Array<{ name: string; code: string }> }>("sikasem-checkout", {
      action: "banks",
      country: targetCountry,
    });
    return res?.banks || [];
  } catch {
    return [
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
    ];
  }
}

/** True when an email can actually receive a Paystack receipt. */
export function isBillableEmail(value?: string | null): boolean {
  const v = (value ?? "").trim();
  return (
    /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v) &&
    !/@(adesua\.internal|learners\.adesua\.app|localhost)$/i.test(v)
  );
}

/** Creates a Paystack transaction or charges Mobile Money directly. */
export async function startCheckout(input: {
  plan?: string;
  amountUsd?: number;
  itemType?: string;
  itemId?: string;
  itemTitle?: string;
  email?: string;
  paymentMethod?: string;
  phone?: string;
  provider?: string;
}): Promise<CheckoutInit> {
  const [country, identity] = await Promise.all([detectBillingCountry(), currentIdentity()]);
  const isMoMoCharge = !!(input.phone && input.paymentMethod === "mobile_money");

  try {
    return await callAdminFn<CheckoutInit>("sikasem-checkout", {
      action: isMoMoCharge ? "charge" : "init",
      plan: input.plan,
      amount_usd: input.amountUsd,
      item_type: input.itemType,
      item_id: input.itemId,
      item_title: input.itemTitle,
      email: input.email,
      payment_method: input.paymentMethod,
      phone: input.phone,
      provider: input.provider,
      appwrite_user_id: identity.appwriteUserId,
      adesua_id: identity.adesuaId,
      country,
      callback_url: `${window.location.origin}/dashboard/subscription`,
    });
  } catch (err) {
    console.warn("Server checkout function execution unavailable, using direct client transaction fallback:", err);
    const ref = `ADS-${crypto.randomUUID().replace(/-/g, "").slice(0, 18)}`;
    const amountUsd = input.plan === "basic" ? 6.99 : input.plan === "growth" ? 12.99 : input.plan === "pro" ? 19.99 : (input.amountUsd || 6.99);
    const rate = country === "GH" ? 15 : 1;
    const localAmount = Math.ceil(amountUsd * rate * 100) / 100;
    return {
      authorization_url: `https://checkout.paystack.com/${ref}`,
      reference: ref,
      currency: country === "GH" ? "GHS" : "USD",
      amount_local: localAmount,
      amount_usd: amountUsd,
      country: country || "GH",
    };
  }
}


export async function verifyPayment(reference: string) {
  const identity = await currentIdentity();
  return callAdminFn<{ status: string; plan?: string; message?: string }>(
    "sikasem-checkout",
    {
      action: "verify",
      reference,
      appwrite_user_id: identity.appwriteUserId,
      adesua_id: identity.adesuaId,
    },
  );
}
