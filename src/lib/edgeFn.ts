import { appwrite } from "@/lib/appwrite";

const PAYSTACK_SECRET_KEY =
  (import.meta.env.VITE_PAYSTACK_SECRET_KEY as string) ||
  (import.meta.env.PAYSTACK_SECRET_KEY as string) ||
  "sk_test_614b136ea58619623e1f0e4b2d56a2ee1b753fa9";

const COUNTRY_CURRENCY: Record<string, string> = {
  GH: "GHS",
  NG: "NGN",
  ZA: "ZAR",
  KE: "KES",
};

const FALLBACK_RATES: Record<string, number> = {
  USD: 1,
  NGN: 1600,
  GHS: 15,
  ZAR: 18,
  KES: 130,
};

const PLAN_PRICE_USD: Record<string, number> = {
  basic: 6.99,
  growth: 12.99,
  pro: 19.99,
};

async function handlePaystackCheckoutAction(body: Record<string, unknown>): Promise<any> {
  const action = String(body?.action ?? "quote");
  const country = String(body?.country || "").toUpperCase() || "GH";
  const currency = COUNTRY_CURRENCY[country] || "GHS";

  let rate = FALLBACK_RATES[currency] || 1;
  if (currency !== "USD") {
    try {
      const fxRes = await fetch("https://open.er-api.com/v6/latest/USD", {
        signal: AbortSignal.timeout(3000),
      });
      const fxData = await fxRes.json();
      if (fxData?.rates?.[currency] && Number.isFinite(fxData.rates[currency])) {
        rate = Number(fxData.rates[currency]);
      }
    } catch {
      /* ignore */
    }
  }

  if (action === "quote") {
    const amountUsd = Number(body?.amount_usd ?? 0);
    const amountLocal = currency === "NGN" || currency === "KES" ? Math.ceil(amountUsd * rate) : Math.ceil(amountUsd * rate * 100) / 100;
    return {
      country,
      currency,
      rate,
      amount_usd: amountUsd,
      amount_local: amountLocal,
      plan_quotes: {
        basic: Math.ceil(6.99 * rate),
        growth: Math.ceil(12.99 * rate),
        pro: Math.ceil(19.99 * rate),
      },
    };
  }

  if (action === "init") {
    const purchaseType = body.plan ? "plan" : "one_time";
    const plan = purchaseType === "plan" ? String(body.plan) : null;
    const amountUsd =
      plan && PLAN_PRICE_USD[plan]
        ? PLAN_PRICE_USD[plan]
        : Number(body.amount_usd ?? 0);

    if (!Number.isFinite(amountUsd) || amountUsd <= 0) {
      throw new Error("This item has no valid price configured.");
    }

    const amountLocal = currency === "NGN" || currency === "KES" ? Math.ceil(amountUsd * rate) : Math.ceil(amountUsd * rate * 100) / 100;
    const reference = `ADS-${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;

    const currentUser = await appwrite.getCurrentUser();
    const isRealEmail = (v: unknown): v is string =>
      typeof v === "string" &&
      /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v.trim()) &&
      !/@(adesua\.internal|learners\.adesua\.app|localhost)$/i.test(v.trim());

    const providedEmail = typeof body.email === "string" ? body.email.trim() : "";
    const email = isRealEmail(providedEmail)
      ? providedEmail
      : isRealEmail(currentUser?.email)
        ? currentUser!.email
        : "billing@adesua.app";

    const callbackUrl =
      typeof body.callback_url === "string" && body.callback_url.startsWith("http")
        ? body.callback_url
        : `${window.location.origin}/dashboard/subscription`;

    // Record pending transaction in Appwrite database
    try {
      await appwrite.createDocument(
        "payments",
        {
          reference,
          user_id: currentUser?.$id || "guest",
          purchase_type: purchaseType,
          plan: plan || null,
          item_type: body.item_type ? String(body.item_type) : null,
          item_id: body.item_id ? String(body.item_id) : null,
          item_title: body.item_title ? String(body.item_title) : null,
          amount_usd: amountUsd,
          amount_local: amountLocal,
          currency,
          fx_rate: rate,
          country,
          status: "pending",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        reference,
      );
    } catch (dbErr) {
      console.warn("Pending payment record creation note:", dbErr);
    }

    // Call Paystack API to initialize transaction
    const candidateCurrencies = Array.from(new Set([currency, "GHS", "NGN", "USD"]));
    let initData: any = null;
    let targetCurrency = currency;
    let targetAmountLocal = amountLocal;

    let lastPsMessage: string | null = null;

    for (const cand of candidateCurrencies) {
      const candRate = cand === "USD" ? 1 : (FALLBACK_RATES[cand] || rate);
      const candAmountLocal = cand === "NGN" || cand === "KES" ? Math.ceil(amountUsd * candRate) : Math.ceil(amountUsd * candRate * 100) / 100;
      const subunits = Math.max(1, Math.round(candAmountLocal * 100));

      try {
        const psRes = await fetch("https://api.paystack.co/transaction/initialize", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            amount: subunits,
            currency: cand,
            reference,
            callback_url: callbackUrl,
            metadata: {
              user_id: currentUser?.$id,
              purchase_type: purchaseType,
              plan,
              item_type: body.item_type,
              item_id: body.item_id,
              item_title: body.item_title,
              amount_usd: amountUsd,
            },
          }),
        });

        const psJson = await psRes.json();
        if (psRes.ok && psJson?.status && psJson?.data?.authorization_url) {
          initData = psJson.data;
          targetCurrency = cand;
          targetAmountLocal = candAmountLocal;
          break;
        } else if (psJson?.message) {
          lastPsMessage = psJson.message;
        }
      } catch (err) {
        console.warn(`Paystack initialize fetch error (${cand}):`, err);
      }
    }

    if (!initData || !initData.authorization_url) {
      throw new Error(lastPsMessage ? `Paystack: ${lastPsMessage}` : "Could not initialize Paystack checkout. Please verify your internet connection or Paystack API credentials.");
    }

    return {
      authorization_url: initData.authorization_url,
      access_code: initData.access_code,
      reference,
      currency: targetCurrency,
      amount_local: targetAmountLocal,
      amount_usd: amountUsd,
      country,
    };
  }

  if (action === "verify") {
    const reference = String(body.reference ?? "");
    if (!reference) throw new Error("Missing transaction reference for verification.");

    let psStatus = "failed";
    let psData: any = null;

    try {
      const verifyRes = await fetch(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
        {
          headers: {
            Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
          },
        },
      );
      const verifyJson = await verifyRes.json();
      if (verifyRes.ok && verifyJson?.status && verifyJson?.data) {
        psData = verifyJson.data;
        psStatus = verifyJson.data.status;
      }
    } catch (err) {
      console.warn("Paystack verify fetch error:", err);
    }

    let paymentDoc: any = null;
    try {
      paymentDoc = await appwrite.getDocument("payments", reference);
    } catch {
      /* ignore */
    }

    if (psStatus === "success") {
      const userId = paymentDoc?.user_id || (await appwrite.getCurrentUser())?.$id;
      const plan = paymentDoc?.plan || body.plan || "growth";
      const purchaseType = paymentDoc?.purchase_type || (plan ? "plan" : "one_time");

      if (paymentDoc) {
        try {
          await appwrite.updateDocument("payments", reference, {
            status: "success",
            raw_json: JSON.stringify(psData ?? {}),
            updated_at: new Date().toISOString(),
          });
        } catch { /* ignore */ }
      }

      if (purchaseType === "plan" && plan && userId) {
        const periodStart = new Date().toISOString();
        const periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

        try {
          const subRes = await appwrite.listDocuments("subscriptions", [`user_id=${userId}`]);
          const existingSub = subRes.documents?.[0];
          const subData = {
            user_id: userId,
            plan,
            status: "active",
            provider: "paystack",
            provider_ref: reference,
            period_start: periodStart,
            period_end: periodEnd,
            seats: 1,
            updated_at: periodStart,
          };

          if (existingSub) {
            await appwrite.updateDocument("subscriptions", existingSub.$id, subData);
          } else {
            await appwrite.createDocument("subscriptions", subData);
          }
        } catch (subErr) {
          console.warn("Could not write subscription to Appwrite:", subErr);
        }

        try {
          await appwrite.updateDocument("profiles", userId, { plan });
        } catch { /* ignore */ }
      }

      if (userId) {
        try {
          await appwrite.createDocument("notifications", {
            user_id: userId,
            kind: "system",
            title: "Payment successful",
            body:
              purchaseType === "plan"
                ? `Your Adesua ${plan} plan is now active.`
                : `Your purchase of "${paymentDoc?.item_title ?? "this resource"}" is confirmed.`,
            read: false,
            created_at: new Date().toISOString(),
          });
        } catch { /* ignore */ }
      }

      return {
        status: "success",
        plan,
        purchase_type: purchaseType,
        item_type: paymentDoc?.item_type,
        item_id: paymentDoc?.item_id,
        message: "Payment confirmed successfully.",
      };
    } else {
      if (paymentDoc) {
        try {
          await appwrite.updateDocument("payments", reference, {
            status: "failed",
            raw_json: JSON.stringify(psData ?? {}),
            updated_at: new Date().toISOString(),
          });
        } catch { /* ignore */ }
      }

      return {
        status: "failed",
        message: psData?.gateway_response || "Payment was not completed.",
      };
    }
  }

  throw new Error(`Unknown Paystack checkout action: ${action}`);
}

/**
 * Transport for privileged server actions executing via Appwrite.
 */
export async function callAdminFn<T = any>(
  name: string,
  body: Record<string, unknown>,
  attempts = 2,
): Promise<T> {
  if (name === "paystack-checkout") {
    return handlePaystackCheckoutAction(body) as Promise<T>;
  }

  let lastMessage = `Request to ${name} failed`;

  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const res = await appwrite.functions.createExecution(name, JSON.stringify(body ?? {}));
      let payload: any = null;
      try {
        payload = res.responseBody ? JSON.parse(res.responseBody) : null;
      } catch {
        payload = null;
      }
      if (res.status === "completed" && payload && payload.error === undefined) {
        return payload as T;
      }
      if (res.status === "failed") {
        lastMessage = payload?.error || res.responseBody || `${name} execution failed`;
      }
    } catch (e: any) {
      lastMessage = e?.message || lastMessage;
    }

    if (attempt < attempts) await new Promise((r) => setTimeout(r, 250 * attempt));
  }

  throw new Error(lastMessage);
}

