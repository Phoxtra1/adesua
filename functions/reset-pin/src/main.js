function createDbClient(endpoint, project, apiKey, dbId) {
  const headers = {
    'X-Appwrite-Project': project,
    'Content-Type': 'application/json',
  };
  if (apiKey) headers['X-Appwrite-Key'] = apiKey;

  return {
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

    async updateUserPassword(userId, password) {
      try {
        const res = await fetch(`${endpoint}/users/${encodeURIComponent(userId)}/password`, {
          method: 'PATCH',
          headers,
          body: JSON.stringify({ password }),
        });
        return res.ok;
      } catch {}
      return false;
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

  const endpoint = process.env.APPWRITE_ENDPOINT || process.env.VITE_APPWRITE_ENDPOINT || 'https://cloud.phoxtra.com/v1';
  const project = process.env.APPWRITE_FUNCTION_PROJECT_ID || process.env.APPWRITE_PROJECT_ID || process.env.VITE_APPWRITE_PROJECT_ID || 'adesua';
  const apiKey = process.env.APPWRITE_API_KEY || process.env.VITE_APPWRITE_API_KEY || '';
  const dbId = process.env.APPWRITE_DATABASE_ID || process.env.VITE_APPWRITE_DATABASE_ID || 'adesua-db';

  const db = createDbClient(endpoint, project, apiKey, dbId);

  const recoveryCode = String(body.recovery_code ?? '').trim().toUpperCase();
  const adesuaId = String(body.adesua_id ?? '').trim().toUpperCase();
  const newPin = String(body.new_pin ?? '').trim();

  if (!/^RC-[A-Z0-9]{3}-[A-Z0-9]{4}$/.test(recoveryCode)) {
    return res.json({ error: 'Enter a valid Recovery ID (RC-XXX-XXXX).' }, 400);
  }
  if (!/^\d{6}$/.test(newPin)) {
    return res.json({ error: 'New PIN must be exactly 6 numeric digits.' }, 400);
  }

  const queries = [`equal("recovery_code", "${recoveryCode}")`];
  if (adesuaId) queries.push(`equal("adesua_id", "${adesuaId}")`);

  const profiles = await db.listDocuments('profiles', queries);
  const profile = profiles[0] || null;

  if (!profile) {
    return res.json({ error: 'Recovery details did not match any account.' }, 400);
  }

  const pId = profile.$id || profile.id;
  const ok = await db.updateUserPassword(pId, `PIN_${newPin}`);
  if (!ok) return res.json({ error: 'Could not reset the PIN. Try again.' }, 400);

  await db.createDocument('notifications', null, {
    user_id: pId,
    kind: 'system',
    title: 'PIN reset',
    body: 'Your 6-digit PIN was reset using your Recovery ID.',
    read: false,
    created_at: new Date().toISOString(),
  });

  await db.createDocument('audit_log', null, {
    action: 'pin_reset',
    target: profile.adesua_id ?? pId,
    metadata_json: JSON.stringify({ user_id: pId }),
    created_at: new Date().toISOString(),
  });

  return res.json({ ok: true, adesua_id: profile.adesua_id });
};
