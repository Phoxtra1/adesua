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

  const announcementId = String(body.announcement_id ?? '');
  if (!announcementId) return res.json({ error: 'announcement_id is required' }, 400);

  const ann = await db.getDocument('announcements', announcementId);
  if (!ann) return res.json({ error: 'announcement not found' }, 404);
  if (ann.status !== 'published') return res.json({ error: 'announcement is not published' }, 400);

  const queries = ['equal("status", "approved")'];
  if (ann.audience && ann.audience !== 'all') {
    queries.push(`equal("level", "${ann.audience}")`);
  }

  const recipients = await db.listDocuments('profiles', queries);

  let delivered = 0;
  for (const r of recipients) {
    const rId = r.$id || r.id;
    const created = await db.createDocument('notifications', null, {
      user_id: rId,
      kind: 'announcement',
      title: ann.title,
      body: ann.body,
      read: false,
      created_at: new Date().toISOString(),
    });
    if (created) delivered++;
  }

  await db.createDocument('audit_log', null, {
    action: 'broadcast_announcement',
    target: ann.title,
    metadata_json: JSON.stringify({ delivered }),
    created_at: new Date().toISOString(),
  });

  return res.json({ ok: true, delivered });
};
