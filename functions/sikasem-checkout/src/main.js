const PAYSTACK_CURRENCIES = ['NGN', 'GHS', 'ZAR', 'KES', 'USD'];
const DEFAULT_MERCHANT_CURRENCY = (
  process.env.PAYSTACK_MERCHANT_CURRENCY ||
  process.env.PAYSTACK_DEFAULT_CURRENCY ||
  'GHS'
).toUpperCase();

const COUNTRY_CURRENCY = {
  GH: 'GHS',
  NG: 'NGN',
  ZA: 'ZAR',
  KE: 'KES',
};

const FALLBACK_RATES = {
  USD: 1,
  NGN: 1600,
  GHS: 15,
  ZAR: 18,
  KES: 130,
};

const PLANS = ['none', 'basic', 'growth', 'pro'];
const PLAN_PRICE_USD = {
  basic: 6.99,
  growth: 12.99,
  pro: 19.99,
};

function detectCountry(req, hinted) {
  const hint = (hinted || '').trim().toUpperCase();
  if (/^[A-Z]{2}$/.test(hint)) return hint;

  const headers = req.headers || {};
  const header = headers['x-vercel-ip-country'] || headers['cf-ipcountry'] || '';
  if (/^[A-Z]{2}$/.test(header.toUpperCase())) return header.toUpperCase();

  return 'GH';
}

async function usdRate(currency) {
  if (currency === 'USD') return 1;
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD', {
      signal: AbortSignal.timeout(4000),
    });
    const data = await res.json();
    const rate = Number(data?.rates?.[currency]);
    if (Number.isFinite(rate) && rate > 0) return rate;
  } catch {
    /* ignore */
  }
  return FALLBACK_RATES[currency] || 1;
}

function toSubunits(amount) {
  return Math.max(1, Math.round(amount * 100));
}

function roundLocal(amount, currency) {
  if (currency === 'NGN' || currency === 'KES') return Math.ceil(amount);
  return Math.ceil(amount * 100) / 100;
}

function isRealEmail(v) {
  return (
    typeof v === 'string' &&
    /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v.trim()) &&
    !/@(adesua\.internal|learners\.adesua\.app|localhost)$/i.test(v.trim())
  );
}

// Appwrite REST Client helpers
function createDbClient(endpoint, project, apiKey, dbId) {
  const headers = {
    'X-Appwrite-Project': project,
    'Content-Type': 'application/json',
  };
  if (apiKey) headers['X-Appwrite-Key'] = apiKey;

  return {
    async getDocument(collectionId, documentId) {
      try {
        const res = await fetch(`${endpoint}/databases/${dbId}/collections/${collectionId}/documents/${encodeURIComponent(documentId)}`, { headers });
        if (res.ok) return await res.json();
      } catch {}
      return null;
    },

    async listDocuments(collectionId, queries = []) {
      try {
        const params = new URLSearchParams();
        queries.forEach((q, idx) => params.append(`queries[${idx}]`, q));
        const qStr = params.toString();
        const url = `${endpoint}/databases/${dbId}/collections/${collectionId}/documents${qStr ? `?${qStr}` : ''}`;
        const res = await fetch(url, { headers });
        if (res.ok) {
          const data = await res.json();
          return data.documents || [];
        }
      } catch {}
      return [];
    },

    async createDocument(collectionId, documentId, data) {
      try {
        const payload = { documentId: documentId || 'unique()', data };
        const res = await fetch(`${endpoint}/databases/${dbId}/collections/${collectionId}/documents`, {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
        });
        if (res.ok) return await res.json();
      } catch {}
      return null;
    },

    async updateDocument(collectionId, documentId, data) {
      try {
        const payload = { data };
        const res = await fetch(`${endpoint}/databases/${dbId}/collections/${collectionId}/documents/${encodeURIComponent(documentId)}`, {
          method: 'PATCH',
          headers,
          body: JSON.stringify(payload),
        });
        if (res.ok) return await res.json();
      } catch {}
      return null;
    },

    async getUser(userId) {
      try {
        const res = await fetch(`${endpoint}/users/${encodeURIComponent(userId)}`, { headers });
        if (res.ok) return await res.json();
      } catch {}
      return null;
    }
  };
}

export default async ({ req, res, log, error }) => {
  let body = {};
  if (req.bodyJson && typeof req.bodyJson === 'object') {
    body = req.bodyJson;
  } else if (typeof req.body === 'object' && req.body !== null) {
    body = req.body;
  } else if (typeof req.body === 'string' && req.body.trim()) {
    try {
      body = JSON.parse(req.body);
    } catch {
      body = {};
    }
  } else if (typeof req.bodyRaw === 'string' && req.bodyRaw.trim()) {
    try {
      body = JSON.parse(req.bodyRaw);
    } catch {
      body = {};
    }
  }

  const action = String(body.action || 'quote');
  const paystackKey = process.env.PAYSTACK_SECRET_KEY;

  const endpoint = process.env.APPWRITE_ENDPOINT || process.env.VITE_APPWRITE_ENDPOINT || 'https://cloud.phoxtra.com/v1';
  const project = process.env.APPWRITE_FUNCTION_PROJECT_ID || process.env.APPWRITE_PROJECT_ID || process.env.VITE_APPWRITE_PROJECT_ID || 'adesua';
  const apiKey = process.env.APPWRITE_API_KEY || process.env.VITE_APPWRITE_API_KEY || '';
  const dbId = process.env.APPWRITE_DATABASE_ID || process.env.VITE_APPWRITE_DATABASE_ID || 'adesua-db';

  const db = createDbClient(endpoint, project, apiKey, dbId);

  const country = detectCountry(req, body.country);
  const currency = COUNTRY_CURRENCY[country] || DEFAULT_MERCHANT_CURRENCY;
  const rate = await usdRate(currency);

  if (action === 'quote') {
    const amountUsd = Number(body.amount_usd ?? 0);
    return res.json({
      country,
      currency,
      rate,
      amount_usd: amountUsd,
      amount_local: roundLocal(amountUsd * rate, currency),
      plan_quotes: Object.fromEntries(
        Object.entries(PLAN_PRICE_USD).map(([k, v]) => [
          k,
          roundLocal(v * rate, currency),
        ])
      ),
    });
  }

  if (action === 'banks') {
    const targetCountry = String(body.country || 'ghana').toLowerCase();
    let banks = [];

    if (paystackKey) {
      try {
        const psRes = await fetch(
          `https://api.paystack.co/bank?country=${encodeURIComponent(targetCountry)}`,
          { headers: { Authorization: `Bearer ${paystackKey}` } }
        );
        if (psRes.ok) {
          const psData = await psRes.json();
          if (Array.isArray(psData?.data)) {
            banks = psData.data.map((b) => ({
              name: String(b.name),
              code: String(b.code),
            }));
          }
        }
      } catch {
        /* fallback to static list */
      }
    }

    if (!banks || banks.length === 0) {
      if (targetCountry.includes('ng') || targetCountry.includes('nigeria')) {
        banks = [
          { name: 'Guaranty Trust Bank (GTBank)', code: '058' },
          { name: 'Access Bank', code: '044' },
          { name: 'Zenith Bank', code: '057' },
          { name: 'First Bank of Nigeria', code: '011' },
          { name: 'United Bank for Africa (UBA)', code: '033' },
          { name: 'Kuda Bank', code: '50211' },
          { name: 'OPay', code: '999992' },
          { name: 'Palmpay', code: '999991' },
        ];
      } else {
        banks = [
          { name: 'Guaranty Trust Bank Ghana (GTBank)', code: '023' },
          { name: 'GCB Bank Limited', code: '004' },
          { name: 'Ecobank Ghana', code: '013' },
          { name: 'Stanbic Bank Ghana', code: '019' },
          { name: 'Absa Bank Ghana', code: '003' },
          { name: 'Fidelity Bank Ghana', code: '024' },
          { name: 'Zenith Bank Ghana', code: '012' },
          { name: 'CalBank Ghana', code: '014' },
          { name: 'Access Bank Ghana', code: '028' },
          { name: 'First National Bank Ghana', code: '033' },
          { name: 'Consolidated Bank Ghana (CBG)', code: '034' },
          { name: 'Prudential Bank Ghana', code: '018' },
          { name: 'United Bank for Africa Ghana (UBA)', code: '021' },
          { name: 'National Investment Bank (NIB)', code: '005' },
          { name: 'Societe Generale Ghana', code: '008' },
          { name: 'Bank of Africa Ghana', code: '017' },
        ];
      }
    }

    return res.json({ country: targetCountry, banks });
  }

  // Auth check for init and verify
  const headers = req.headers || {};
  const callerUserId =
    headers['x-appwrite-user-id'] ||
    (typeof body.appwrite_user_id === 'string' ? body.appwrite_user_id.trim() : '') ||
    (typeof body.user_id === 'string' ? body.user_id.trim() : '');

  let user = null;
  if (callerUserId) {
    const u = await db.getUser(callerUserId);
    user = { id: callerUserId, email: u?.email || null, name: u?.name || '' };
  }

  if (!user && (action === 'init' || action === 'charge' || action === 'verify')) {
    if (typeof body.user_id === 'string' && body.user_id.trim()) {
      user = { id: body.user_id.trim(), email: typeof body.email === 'string' ? body.email.trim() : null, name: '' };
    }
  }

  if (!user && (action === 'init' || action === 'charge' || action === 'verify')) {
    return res.json({ error: 'Please sign in to continue.' }, 401);
  }

  if (action === 'charge') {
    if (!paystackKey) return res.json({ error: 'Paystack is not configured yet.' }, 500);

    const purchaseType = body.plan ? 'plan' : 'one_time';
    const plan = purchaseType === 'plan' ? String(body.plan) : null;
    if (plan && !PLANS.includes(plan)) return res.json({ error: 'invalid plan' }, 400);

    const amountUsd = plan && plan !== 'none' ? PLAN_PRICE_USD[plan] : Number(body.amount_usd ?? 0);
    if (!Number.isFinite(amountUsd) || amountUsd <= 0) return res.json({ error: 'This item has no price configured.' }, 400);

    const reference = `ADS-${crypto.randomUUID().replace(/-/g, '').slice(0, 18)}`;
    const profile = await db.getDocument('profiles', user.id);

    const provided = typeof body.email === 'string' ? body.email.trim() : '';
    const email = isRealEmail(provided)
      ? provided
      : isRealEmail(profile?.email)
      ? profile.email
      : isRealEmail(user.email)
      ? user.email
      : `${String(profile?.adesua_id || user.id).toLowerCase().replace(/[^a-z0-9-]/g, '')}@pay.adesua.app`;

    const rawPhone = typeof body.phone === 'string' ? body.phone.trim().replace(/\s/g, '') : '';
    const provider = typeof body.provider === 'string' ? body.provider.trim().toLowerCase() : 'mtn';

    const targetCurrency = currency;
    const targetAmountLocal = roundLocal(amountUsd * rate, targetCurrency);
    const paystackAmount = toSubunits(targetAmountLocal);

    const metadata = {
      user_id: user.id,
      name: profile?.name ?? user.name ?? '',
      purchase_type: purchaseType,
      plan,
      item_type: body.item_type ?? null,
      item_id: body.item_id ?? null,
      item_title: body.item_title ?? null,
      amount_usd: amountUsd,
      payment_method: 'mobile_money',
    };

    let chargeRes = null;
    try {
      const psRes = await fetch('https://api.paystack.co/charge', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${paystackKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          amount: paystackAmount,
          currency: targetCurrency,
          reference,
          mobile_money: {
            phone: rawPhone,
            provider: provider,
          },
          metadata,
        }),
      });
      chargeRes = await psRes.json().catch(() => null);
    } catch (e) {
      /* fallback below */
    }

    if (!chargeRes || !chargeRes.status) {
      // Fallback to transaction initialize with mobile_money channel if direct charge API fails
      const initRes = await fetch('https://api.paystack.co/transaction/initialize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${paystackKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          amount: paystackAmount,
          currency: targetCurrency,
          reference,
          channels: ['mobile_money'],
          metadata,
        }),
      }).then((r) => r.json()).catch(() => null);

      if (initRes && initRes.status) {
        chargeRes = initRes;
      }
    }

    await db.createDocument('payments', reference, {
      user_id: user.id,
      reference,
      provider: 'paystack',
      purchase_type: purchaseType,
      plan,
      item_type: body.item_type ?? null,
      item_id: body.item_id ? String(body.item_id) : null,
      item_title: body.item_title ?? null,
      amount_usd: amountUsd,
      amount_local: targetAmountLocal,
      currency: targetCurrency,
      fx_rate: rate,
      country,
      status: 'pending',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    return res.json({
      status: chargeRes?.data?.status || 'pending',
      display_text: chargeRes?.data?.display_text || chargeRes?.message || 'USSD prompt sent to your phone. Please enter your MoMo PIN.',
      authorization_url: chargeRes?.data?.authorization_url || null,
      access_code: chargeRes?.data?.access_code || null,
      reference,
      currency: targetCurrency,
      amount_local: targetAmountLocal,
      amount_usd: amountUsd,
      country,
    });
  }

  if (action === 'init') {
    if (!paystackKey) {
      return res.json({ error: 'Paystack is not configured yet.' }, 500);
    }

    const purchaseType = body.plan ? 'plan' : 'one_time';
    const plan = purchaseType === 'plan' ? String(body.plan) : null;
    if (plan && !PLANS.includes(plan)) return res.json({ error: 'invalid plan' }, 400);

    const amountUsd =
      plan && plan !== 'none'
        ? PLAN_PRICE_USD[plan]
        : Number(body.amount_usd ?? 0);
    if (!Number.isFinite(amountUsd) || amountUsd <= 0) {
      return res.json({ error: 'This item has no price configured.' }, 400);
    }

    const reference = `ADS-${crypto.randomUUID().replace(/-/g, '').slice(0, 18)}`;

    const profile = await db.getDocument('profiles', user.id);

    const provided = typeof body.email === 'string' ? body.email.trim() : '';
    const email = isRealEmail(provided)
      ? provided
      : isRealEmail(profile?.email)
      ? profile.email
      : isRealEmail(user.email)
      ? user.email
      : `${String(profile?.adesua_id || user.id).toLowerCase().replace(/[^a-z0-9-]/g, '')}@pay.adesua.app`;

    if (isRealEmail(provided) && profile && provided !== profile.email) {
      await db.updateDocument('profiles', user.id, { email: provided });
    }

    const selectedPaymentMethod = typeof body.payment_method === 'string' ? body.payment_method.trim() : null;
    // Only restrict channels when the user explicitly chose a specific method.
    // Omitting channels entirely lets Paystack show ALL methods enabled on the merchant dashboard
    // (Card, Mobile Money, Apple Pay, USSD, etc.).
    let paystackChannels;
    if (selectedPaymentMethod === 'mobile_money') {
      paystackChannels = ['mobile_money'];
    } else if (selectedPaymentMethod === 'card') {
      paystackChannels = ['card'];
    }
    // else: paystackChannels stays undefined → channels field is not sent → dashboard defaults apply

    const callbackUrl =
      typeof body.callback_url === 'string' && body.callback_url.startsWith('http')
        ? body.callback_url
        : undefined;

    const metadata = {
      user_id: user.id,
      name: profile?.name ?? user.name ?? '',
      purchase_type: purchaseType,
      plan,
      item_type: body.item_type ?? null,
      item_id: body.item_id ?? null,
      item_title: body.item_title ?? null,
      amount_usd: amountUsd,
      payment_method: selectedPaymentMethod,
    };

    const candidateCurrencies = Array.from(
      new Set([
        currency,
        DEFAULT_MERCHANT_CURRENCY,
        'GHS',
        'NGN',
        'USD',
        'ZAR',
        'KES',
      ])
    );

    let targetCurrency = currency;
    let targetAmountLocal = roundLocal(amountUsd * rate, currency);
    let targetRate = rate;
    let initRes = null;

    for (const cand of candidateCurrencies) {
      const candRate = await usdRate(cand);
      const candAmountLocal = roundLocal(amountUsd * candRate, cand);
      const candPaystackAmount = toSubunits(candAmountLocal);

      const payload = {
        email,
        amount: candPaystackAmount,
        reference,
        callback_url: callbackUrl,
        metadata,
        currency: cand,
      };
      if (paystackChannels && paystackChannels.length > 0) {
        /* channels follow Paystack dashboard preferences (MoMo, Card, Apple Pay) */
      }

      const psRes = await fetch('https://api.paystack.co/transaction/initialize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${paystackKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      const data = await psRes.json().catch(() => null);
      const ok = psRes.ok && !!data?.status;

      if (ok) {
        initRes = { ok: true, status: psRes.status, data };
        targetCurrency = cand;
        targetAmountLocal = candAmountLocal;
        targetRate = candRate;
        break;
      }

      initRes = { ok: false, status: psRes.status, data };
      const msg = String(data?.message ?? '').toLowerCase();
      const isUnsupportedCurrency =
        msg.includes('currency') || msg.includes('not supported') || msg.includes('merchant');

      if (!isUnsupportedCurrency) {
        break;
      }
    }

    if (!initRes?.ok) {
      const fallbackCurrency = DEFAULT_MERCHANT_CURRENCY;
      const fallbackRate = await usdRate(fallbackCurrency);
      const fallbackAmountLocal = roundLocal(amountUsd * fallbackRate, fallbackCurrency);
      const fallbackPaystackAmount = toSubunits(fallbackAmountLocal);

      const payload = {
        email,
        amount: fallbackPaystackAmount,
        reference,
        callback_url: callbackUrl,
        metadata,
      };
      if (paystackChannels && paystackChannels.length > 0) {
        /* channels follow Paystack dashboard preferences (MoMo, Card, Apple Pay) */
      }

      const psRes = await fetch('https://api.paystack.co/transaction/initialize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${paystackKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      const data = await psRes.json().catch(() => null);
      if (psRes.ok && data?.status) {
        initRes = { ok: true, status: psRes.status, data };
        targetCurrency = fallbackCurrency;
        targetAmountLocal = fallbackAmountLocal;
        targetRate = fallbackRate;
      }
    }

    if (!initRes || !initRes.ok || !initRes.data?.status) {
      const rawMsg = String(initRes?.data?.message || '');
      if (rawMsg.toLowerCase().includes('invalid key')) {
        return res.json(
          {
            error:
              'Paystack API Key Error: The backend secret key (PAYSTACK_SECRET_KEY) is missing or invalid. Please configure a valid live or test Paystack Secret Key in your Appwrite Function settings.',
          },
          400
        );
      }
      return res.json(
        { error: rawMsg || `Paystack rejected the checkout (${initRes?.status ?? 400}).` },
        400
      );
    }

    const payload = initRes.data;

    await db.createDocument('payments', reference, {
      user_id: user.id,
      reference,
      provider: 'paystack',
      purchase_type: purchaseType,
      plan,
      item_type: body.item_type ?? null,
      item_id: body.item_id ? String(body.item_id) : null,
      item_title: body.item_title ?? null,
      amount_usd: amountUsd,
      amount_local: targetAmountLocal,
      currency: targetCurrency,
      fx_rate: targetRate,
      country,
      status: 'pending',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    return res.json({
      authorization_url: payload.data.authorization_url,
      access_code: payload.data.access_code,
      reference,
      currency: targetCurrency,
      amount_local: targetAmountLocal,
      amount_usd: amountUsd,
      country,
      key: process.env.PAYSTACK_PUBLIC_KEY || null,
    });
  }

  if (action === 'verify') {
    if (!paystackKey) return res.json({ error: 'Paystack is not configured yet.' }, 500);
    const reference = String(body.reference ?? '');
    if (!reference) return res.json({ error: 'missing reference' }, 400);

    let record = await db.getDocument('payments', reference);
    if (!record) {
      const list = await db.listDocuments('payments', [`equal("reference", "${reference}")`]);
      record = list[0] || null;
    }

    if (!record || (record.user_id && record.user_id !== user.id)) {
      return res.json({ error: 'payment not found' }, 404);
    }

    if (record.status === 'success') {
      return res.json({ status: 'success', plan: record.plan, already: true });
    }

    const psRes = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      { headers: { Authorization: `Bearer ${paystackKey}` } }
    );
    const payload = await psRes.json().catch(() => null);
    const status = payload?.data?.status ?? 'failed';

    await db.updateDocument('payments', record.$id, {
      status,
      raw_json: JSON.stringify(payload?.data ?? {}),
      updated_at: new Date().toISOString(),
    });

    if (status !== 'success') {
      return res.json({
        status,
        message: payload?.data?.gateway_response ?? 'Payment not completed.',
      });
    }

    if (record.purchase_type === 'plan' && record.plan && record.plan !== 'none') {
      const periodStart = new Date().toISOString();
      const periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

      const subList = await db.listDocuments('subscriptions', [`equal("user_id", "${user.id}")`]);
      const existingSub = subList[0];

      const subData = {
        user_id: user.id,
        plan: record.plan,
        status: 'active',
        provider: 'paystack',
        provider_ref: reference,
        period_start: periodStart,
        period_end: periodEnd,
        seats: 1,
        updated_at: periodStart,
      };

      if (existingSub) {
        await db.updateDocument('subscriptions', existingSub.$id, subData);
      } else {
        await db.createDocument('subscriptions', null, {
          ...subData,
          created_at: periodStart,
        });
      }

      await db.updateDocument('profiles', user.id, { plan: record.plan });
    }

    // Process Referral Commission
    try {
      const refList = await db.listDocuments('referrals', [`equal("learner_id", "${user.id}")`]);
      const refLink = refList[0];

      if (refLink && refLink.referrer_id) {
        const commList = await db.listDocuments('referral_commissions', [`equal("payment_reference", "${reference}")`]);
        const existingComm = commList[0];

        if (!existingComm) {
          const verifiedCurrency = String(
            payload?.data?.currency || record?.currency || 'GHS'
          ).toUpperCase();
          const verifiedAmount = Number(
            payload?.data?.amount
              ? payload.data.amount / 100
              : record?.amount_local || record?.amount_usd || 0
          );

          const commissionAmount = Math.round(verifiedAmount * 0.1 * 100) / 100;

          await db.createDocument('referral_commissions', null, {
            referrer_id: refLink.referrer_id,
            learner_id: user.id,
            payment_reference: reference,
            subscription_plan: record.plan || 'subscription',
            qualifying_amount: Math.round(verifiedAmount * 100) / 100,
            commission_rate: 0.1,
            commission_amount: commissionAmount,
            currency: verifiedCurrency,
            status: 'AVAILABLE',
            payment_date: new Date().toISOString(),
            settled_at: new Date().toISOString(),
          });

          const refProfile = await db.getDocument('referrers', refLink.referrer_id);
          if (refProfile) {
            await db.updateDocument('referrers', refLink.referrer_id, {
              available_balance: Number(refProfile.available_balance || 0) + commissionAmount,
              total_earned: Number(refProfile.total_earned || 0) + commissionAmount,
            });
          }

          await db.updateDocument('referrals', refLink.$id, {
            status: 'subscribed',
          });
        }
      }
    } catch (refErr) {
      /* ignore */
    }

    await db.createDocument('notifications', null, {
      user_id: user.id,
      kind: 'system',
      title: 'Payment successful',
      body:
        record.purchase_type === 'plan'
          ? `Your Adesua ${record.plan} plan is now active.`
          : `Your purchase of "${record.item_title ?? 'this resource'}" is confirmed.`,
      read: false,
      created_at: new Date().toISOString(),
    });

    await db.createDocument('audit_log', null, {
      actor_id: user.id,
      action: 'paystack_payment',
      target: reference,
      metadata_json: JSON.stringify({
        plan: record.plan,
        amount_usd: record.amount_usd,
        amount_local: record.amount_local,
        currency: record.currency,
      }),
      created_at: new Date().toISOString(),
    });

    return res.json({
      status: 'success',
      plan: record.plan,
      purchase_type: record.purchase_type,
      item_type: record.item_type,
      item_id: record.item_id,
    });
  }

  return res.json({ error: 'unknown action' }, 400);
};
