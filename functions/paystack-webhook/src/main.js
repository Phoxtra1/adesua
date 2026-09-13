const toHex = (buf) =>
  Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

async function sign(secret, payload) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-512' },
    false,
    ['sign']
  );
  return toHex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload)));
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return out === 0;
}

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
    }
  };
}

export default async ({ req, res, log, error }) => {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) return res.json({ error: 'paystack not configured' }, 500);

  const endpoint = process.env.APPWRITE_ENDPOINT || process.env.VITE_APPWRITE_ENDPOINT || 'https://cloud.phoxtra.com/v1';
  const project = process.env.APPWRITE_FUNCTION_PROJECT_ID || process.env.APPWRITE_PROJECT_ID || process.env.VITE_APPWRITE_PROJECT_ID || 'adesua';
  const apiKey = process.env.APPWRITE_API_KEY || process.env.VITE_APPWRITE_API_KEY || '';
  const dbId = process.env.APPWRITE_DATABASE_ID || process.env.VITE_APPWRITE_DATABASE_ID || 'adesua-db';

  const db = createDbClient(endpoint, project, apiKey, dbId);

  const logEvent = async (row) => {
    try {
      await db.createDocument('webhook_events', null, {
        ...row,
        created_at: new Date().toISOString(),
      });
    } catch (_) {}
  };

  try {
    const raw = typeof req.bodyRaw === 'string' ? req.bodyRaw : (typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {}));
    const headers = req.headers || {};
    const signature = headers['x-paystack-signature'] || '';
    const expected = await sign(secret, raw);

    let parsed = {};
    try { parsed = JSON.parse(raw); } catch {}

    const eventType = String(parsed?.event ?? '');
    const eventData = parsed?.data ?? {};
    const eventRef = String(eventData?.reference ?? '');

    if (!signature || !timingSafeEqual(signature, expected)) {
      await logEvent({
        event_type: eventType || 'unknown',
        reference: eventRef,
        signature_valid: false,
        payment_status: String(eventData?.status ?? ''),
        outcome: 'rejected: invalid signature',
      });
      return res.json({ error: 'invalid signature' }, 401);
    }

    const reference = eventRef;
    if (!reference) {
      await logEvent({
        event_type: eventType,
        reference: '',
        signature_valid: true,
        outcome: 'ignored: no reference on event',
      });
      return res.json({ received: true });
    }

    if (eventType.startsWith('transfer.')) {
      const transferRef = String(eventData?.reference || reference);
      const wList = await db.listDocuments('referral_withdrawals', [`equal("withdrawal_reference", "${transferRef}")`]);
      const wRecord = wList[0];

      if (wRecord) {
        const refProfile = await db.getDocument('referrers', wRecord.referrer_id);
        const wAmount = Number(wRecord.amount || 0);

        if (eventType === 'transfer.success') {
          await db.updateDocument('referral_withdrawals', wRecord.$id || wRecord.id, {
            status: 'successful',
            completed_at: new Date().toISOString(),
          });

          if (refProfile) {
            await db.updateDocument('referrers', refProfile.$id || refProfile.id, {
              reserved_balance: Math.max(0, Number(refProfile.reserved_balance || 0) - wAmount),
              total_paid_out: Number(refProfile.total_paid_out || 0) + wAmount,
            });
          }
          return res.json({ received: true, transfer_status: 'successful' });
        }

        if (eventType === 'transfer.failed' || eventType === 'transfer.reversed') {
          const reason = String(eventData?.reason || eventData?.gateway_response || 'Transfer failed or reversed by Paystack.');
          await db.updateDocument('referral_withdrawals', wRecord.$id || wRecord.id, {
            status: eventType === 'transfer.failed' ? 'failed' : 'reversed',
            failure_reason: reason,
          });

          if (refProfile) {
            await db.updateDocument('referrers', refProfile.$id || refProfile.id, {
              reserved_balance: Math.max(0, Number(refProfile.reserved_balance || 0) - wAmount),
              available_balance: Number(refProfile.available_balance || 0) + wAmount,
            });
          }
          return res.json({ received: true, transfer_status: eventType });
        }
      }
    }

    let record = await db.getDocument('payments', reference);
    if (!record) {
      const pList = await db.listDocuments('payments', [`equal("reference", "${reference}")`]);
      record = pList[0] || null;
    }

    if (!record) {
      await logEvent({
        event_type: eventType,
        reference,
        signature_valid: true,
        payment_status: String(eventData?.status ?? ''),
        outcome: 'ignored: reference not found in payments',
      });
      return res.json({ received: true, unknown_reference: true });
    }

    const success = eventType === 'charge.success' && eventData?.status === 'success';
    const status = success ? 'success' : (eventData?.status ?? 'failed');

    if (record.status === 'success') {
      await logEvent({
        event_type: eventType,
        reference,
        signature_valid: true,
        payment_status: record.status,
        user_id: record.user_id,
        plan: record.plan,
        amount_local: record.amount_local,
        currency: record.currency,
        subscription_updated: false,
        outcome: 'duplicate: payment already settled',
      });
      return res.json({ received: true, already: true });
    }

    await db.updateDocument('payments', record.$id || record.id, {
      status,
      raw_json: JSON.stringify(eventData),
      updated_at: new Date().toISOString(),
    });

    if (!success) {
      await logEvent({
        event_type: eventType,
        reference,
        signature_valid: true,
        payment_status: status,
        user_id: record.user_id,
        plan: record.plan,
        amount_local: record.amount_local,
        currency: record.currency,
        subscription_updated: false,
        outcome: `payment not successful (${status})`,
      });
      return res.json({ received: true, status });
    }

    let subscriptionUpdated = false;
    if (record.purchase_type === 'plan' && record.plan && record.plan !== 'none') {
      const periodStart = new Date().toISOString();
      const periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      const subData = {
        user_id: record.user_id,
        plan: record.plan,
        status: 'active',
        provider: 'paystack',
        provider_ref: reference,
        period_start: periodStart,
        period_end: periodEnd,
        seats: 1,
        updated_at: periodStart,
      };

      const existingSubs = await db.listDocuments('subscriptions', [`equal("user_id", "${record.user_id}")`]);
      if (existingSubs.length > 0) {
        await db.updateDocument('subscriptions', existingSubs[0].$id || existingSubs[0].id, subData);
      } else {
        await db.createDocument('subscriptions', null, { ...subData, created_at: periodStart });
      }
      await db.updateDocument('profiles', record.user_id, { plan: record.plan });
      subscriptionUpdated = true;
    }

    try {
      const refList = await db.listDocuments('referrals', [`equal("learner_id", "${record.user_id}")`]);
      const refLink = refList[0];

      if (refLink && refLink.referrer_id) {
        const commList = await db.listDocuments('referral_commissions', [`equal("payment_reference", "${reference}")`]);
        if (commList.length === 0) {
          const verifiedCurrency = String(eventData?.currency || record?.currency || 'GHS').toUpperCase();
          const verifiedAmount = Number(
            eventData?.amount ? eventData.amount / 100 : record?.amount_local || record?.amount_usd || 0
          );
          const commissionAmount = Math.round(verifiedAmount * 0.1 * 100) / 100;

          await db.createDocument('referral_commissions', null, {
            referrer_id: refLink.referrer_id,
            learner_id: record.user_id,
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

          await db.updateDocument('referrals', refLink.$id || refLink.id, { status: 'subscribed' });
        }
      }
    } catch (refErr) {
      log('Referral commission processing note: ' + String(refErr));
    }

    await db.createDocument('notifications', null, {
      user_id: record.user_id,
      kind: 'system',
      title: 'Payment successful',
      body: record.purchase_type === 'plan'
        ? `Your Adesua ${record.plan} plan is now active.`
        : `Your purchase of "${record.item_title ?? 'this resource'}" is confirmed.`,
      read: false,
      created_at: new Date().toISOString(),
    });

    await db.createDocument('audit_log', null, {
      actor_id: record.user_id,
      action: 'paystack_webhook',
      target: reference,
      metadata_json: JSON.stringify({ plan: record.plan, event: eventType, currency: record.currency }),
      created_at: new Date().toISOString(),
    });

    await logEvent({
      event_type: eventType,
      reference,
      signature_valid: true,
      payment_status: 'success',
      user_id: record.user_id,
      plan: record.plan,
      amount_local: record.amount_local,
      currency: record.currency,
      subscription_updated: subscriptionUpdated,
      outcome: subscriptionUpdated ? `activated ${record.plan}` : 'one-time confirmed',
    });

    return res.json({ received: true, status: 'success' });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'unknown error';
    await logEvent({
      event_type: 'error',
      signature_valid: false,
      outcome: `handler error: ${msg}`,
    });
    return res.json({ error: msg }, 500);
  }
};
