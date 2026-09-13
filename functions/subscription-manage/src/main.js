const PLANS = ['none', 'basic', 'growth', 'pro'];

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
  let body = {};
  if (req.bodyJson && typeof req.bodyJson === 'object') {
    body = req.bodyJson;
  } else if (typeof req.body === 'object' && req.body !== null) {
    body = req.body;
  } else if (typeof req.body === 'string' && req.body.trim()) {
    try { body = JSON.parse(req.body); } catch {}
  } else if (typeof req.bodyRaw === 'string' && req.bodyRaw.trim()) {
    try { body = JSON.parse(req.bodyRaw); } catch {}
  }

  const headers = req.headers || {};
  const userId = headers['x-appwrite-user-id'] || body.user_id;

  if (!userId) {
    return res.json({ error: 'unauthorized' }, 401);
  }

  const plan = String(body.plan ?? '');
  if (!PLANS.includes(plan)) return res.json({ error: 'invalid plan' }, 400);

  const endpoint = process.env.APPWRITE_ENDPOINT || process.env.VITE_APPWRITE_ENDPOINT || 'https://cloud.phoxtra.com/v1';
  const project = process.env.APPWRITE_FUNCTION_PROJECT_ID || process.env.APPWRITE_PROJECT_ID || process.env.VITE_APPWRITE_PROJECT_ID || 'adesua';
  const apiKey = process.env.APPWRITE_API_KEY || process.env.VITE_APPWRITE_API_KEY || '';
  const dbId = process.env.APPWRITE_DATABASE_ID || process.env.VITE_APPWRITE_DATABASE_ID || 'adesua-db';

  const db = createDbClient(endpoint, project, apiKey, dbId);

  const settings = await db.getDocument('platform_settings', 'settings_main');

  const allowed = plan === 'none' || settings?.test_mode === true;
  if (!allowed) {
    return res.json(
      {
        error: 'payment_required',
        message: 'Checkout is not activated yet. Enable Test Mode to preview paid tiers.',
        payments_enabled: !!settings?.payments_enabled,
      },
      402
    );
  }

  const periodEnd = plan === 'none' ? null : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const subs = await db.listDocuments('subscriptions', [`equal("user_id", "${userId}")`]);
  const existing = subs[0] || null;

  const record = {
    user_id: userId,
    plan,
    status: plan === 'none' ? 'inactive' : 'active',
    provider: settings?.test_mode ? 'test_mode' : null,
    period_start: plan === 'none' ? null : new Date().toISOString(),
    period_end: periodEnd,
    seats: 1,
    updated_at: new Date().toISOString(),
  };

  if (existing) {
    await db.updateDocument('subscriptions', existing.$id || existing.id, record);
  } else {
    await db.createDocument('subscriptions', null, { ...record, created_at: new Date().toISOString() });
  }

  await db.updateDocument('profiles', userId, { plan });

  await db.createDocument('notifications', null, {
    user_id: userId,
    kind: 'system',
    title: plan === 'none' ? 'Subscription cancelled' : 'Subscription updated',
    body: plan === 'none' ? 'Your Adesua plan has been set back to free.' : `Your Adesua plan is now ${plan}.`,
    read: false,
    created_at: new Date().toISOString(),
  });

  await db.createDocument('audit_log', null, {
    actor_id: userId,
    action: 'subscription_change',
    target: userId,
    metadata_json: JSON.stringify({ plan }),
    created_at: new Date().toISOString(),
  });

  return res.json({ plan, status: record.status, period_end: periodEnd });
};
