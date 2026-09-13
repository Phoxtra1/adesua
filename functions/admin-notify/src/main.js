const KINDS = ['system', 'verification', 'announcement', 'reply', 'assignment'];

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

  const endpoint = process.env.APPWRITE_ENDPOINT || process.env.VITE_APPWRITE_ENDPOINT || 'https://cloud.phoxtra.com/v1';
  const project = process.env.APPWRITE_FUNCTION_PROJECT_ID || process.env.APPWRITE_PROJECT_ID || process.env.VITE_APPWRITE_PROJECT_ID || 'adesua';
  const apiKey = process.env.APPWRITE_API_KEY || process.env.VITE_APPWRITE_API_KEY || '';
  const dbId = process.env.APPWRITE_DATABASE_ID || process.env.VITE_APPWRITE_DATABASE_ID || 'adesua-db';

  const db = createDbClient(endpoint, project, apiKey, dbId);

  const action = String(body.action ?? 'send').toLowerCase();

  if (action === 'mark_read') {
    const id = String(body.notification_id ?? '');
    if (!id) return res.json({ error: 'notification_id is required' }, 400);
    const updated = await db.updateDocument('notifications', id, { read: true });
    if (!updated) return res.json({ error: 'Failed to update notification' }, 400);
    return res.json({ ok: true });
  }

  const title = String(body.title ?? '').trim();
  const message = String(body.body ?? body.message ?? '').trim();
  const kindInput = String(body.kind ?? 'system');
  const kind = KINDS.includes(kindInput) ? kindInput : 'system';
  const needsResponse = Boolean(body.needs_response);

  if (!title || !message) return res.json({ error: 'title and body are required' }, 400);

  const userId = body.user_id ? String(body.user_id) : null;
  const audience = String(body.audience ?? (userId ? 'user' : 'all'));

  let recipients = [];
  if (userId) {
    recipients = [userId];
  } else {
    const queries = ['equal("status", "approved")'];
    if (audience && audience !== 'all') {
      queries.push(`equal("level", "${audience}")`);
    }
    const profiles = await db.listDocuments('profiles', queries);
    recipients = profiles.map((p) => p.$id || p.id);
  }

  if (!recipients.length) return res.json({ ok: true, delivered: 0 });

  if (userId && kind === 'verification' && needsResponse) {
    await db.updateDocument('profiles', userId, {
      status: 'info_requested',
      updated_at: new Date().toISOString(),
    });
  }

  let deliveredCount = 0;
  for (const rId of recipients) {
    const created = await db.createDocument('notifications', null, {
      user_id: rId,
      kind,
      title,
      body: message,
      needs_response: needsResponse,
      read: false,
      created_at: new Date().toISOString(),
    });
    if (created) deliveredCount++;
  }

  await db.createDocument('audit_log', null, {
    action: 'send_message',
    target: title,
    metadata_json: JSON.stringify({ audience, delivered: deliveredCount }),
    created_at: new Date().toISOString(),
  });

  return res.json({ ok: true, delivered: deliveredCount });
};
