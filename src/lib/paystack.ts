import { callAdminFn } from "@/lib/store";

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
    const cached = sessionStorage.getItem(COUNTRY_CACHE_KEY);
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

    if (!country) {
      try {
        const response = await fetch("https://ipapi.co/country/", {
          signal: AbortSignal.timeout(1500),
        });
        const detected = (await response.text()).trim().toUpperCase();
        if (/^[A-Z]{2}$/.test(detected)) country = detected;
      } catch {
        /* ignore */
      }
    }

    country = country || "US";
    try {
      sessionStorage.setItem(COUNTRY_CACHE_KEY, country);
    } catch { /* ignore */ }
    return country;
  } catch {
    return "US";
  }
}

/** Display-only conversion of a USD price into the buyer's local currency. */
export async function getQuote(amountUsd = 0): Promise<Quote> {
  const country = await detectBillingCountry();
  return callAdminFn<Quote>("paystack-checkout", {
    action: "quote",
    amount_usd: amountUsd,
    country,
  });
}

/** True when an email can actually receive a Paystack receipt. */
export function isBillableEmail(value?: string | null): boolean {
  const v = (value ?? "").trim();
  return (
    /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v) &&
    !/@(adesua\.internal|learners\.adesua\.app|localhost)$/i.test(v)
  );
}

/** Creates a Paystack transaction and returns the hosted checkout URL. */
export async function startCheckout(input: {
  plan?: string;
  amountUsd?: number;
  itemType?: string;
  itemId?: string;
  itemTitle?: string;
  email?: string;
  paymentMethod?: string;
}): Promise<CheckoutInit> {
  const country = await detectBillingCountry();
  return callAdminFn<CheckoutInit>("paystack-checkout", {
    action: "init",
    plan: input.plan,
    amount_usd: input.amountUsd,
    item_type: input.itemType,
    item_id: input.itemId,
    item_title: input.itemTitle,
    email: input.email,
    payment_method: input.paymentMethod,
    country,
    callback_url: `${window.location.origin}/dashboard/subscription`,
  });
}


export async function verifyPayment(reference: string) {
  return callAdminFn<{ status: string; plan?: string; message?: string }>(
    "paystack-checkout",
    { action: "verify", reference },
  );
}
