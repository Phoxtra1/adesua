const COLLECTIONS = new Set([
  'profiles',
  'books',
  'careers',
  'schools',
  'scholarships',
  'opportunities',
  'institutions',
  'announcements',
  'examiner_users',
  'examiner_organizations',
  'examiner_subscriptions',
  'examiner_feedback',
  'user_feedback',
  'promotions',
]);

const BLOB_COLLECTIONS = new Set(['promotions']);

function createDbClient(endpoint, project, apiKey, dbId) {
  let lastError = '';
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
        if (res.status === 404) return null;
        const body = await res.json().catch(() => null);
        throw new Error(body?.message || `Could not verify document (${res.status}).`);
      } catch (err) {
        if (err instanceof Error) throw err;
      }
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

    getLastError() { return lastError; },

    async createDocument(collectionId, documentId, data) {
      try {
        const payload = { documentId: documentId || 'unique()', data };
        const res = await fetch(`${endpoint}/databases/${dbId}/collections/${collectionId}/documents`, {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
        });
        const resData = await res.json().catch(() => null);
        if (res.ok) return resData;
        if (resData && resData.message) lastError = resData.message;
      } catch (err) {
        lastError = err ? err.message : 'createDocument failed';
      }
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
        const resData = await res.json().catch(() => null);
        if (res.ok) return resData;
        if (resData && resData.message) lastError = resData.message;
      } catch (err) {
        lastError = err ? err.message : 'updateDocument failed';
      }
      return null;
    },

    async deleteDocument(collectionId, documentId) {
      try {
        const res = await fetch(`${endpoint}/databases/${dbId}/collections/${collectionId}/documents/${encodeURIComponent(documentId)}`, {
          method: 'DELETE',
          headers,
        });
        return res.ok || res.status === 404;
      } catch {}
      return false;
    },

    async deleteUser(userId) {
      try {
        const res = await fetch(`${endpoint}/users/${encodeURIComponent(userId)}`, {
          method: 'DELETE',
          headers,
        });
        return res.ok || res.status === 404;
      } catch {}
      return false;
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

  const action = String(body.action ?? '');

  if (action === 'delete_user') {
    const userId = String(body.user_id ?? '').trim();
    const adesuaId = String(body.adesua_id ?? '').trim().toUpperCase();
    if (!userId && !adesuaId) return res.json({ error: 'user_id or adesua_id is required' }, 400);

    const targets = new Set();
    if (userId) targets.add(userId);

    if (adesuaId) {
      const docs = await db.listDocuments('profiles', [`equal("adesua_id", "${adesuaId}")`]);
      for (const d of docs) targets.add(d.$id || d.id);
    }

    let removedDocs = 0;
    let removedAccounts = 0;
    for (const id of targets) {
      const delDoc = await db.deleteDocument('profiles', id);
      if (delDoc) removedDocs++;
      const delAcc = await db.deleteUser(id);
      if (delAcc) removedAccounts++;
    }

    return res.json({ ok: true, removed_documents: removedDocs, removed_accounts: removedAccounts });
  }

  if (action === 'list_documents') {
    const collection = String(body.collection ?? '');
    if (!COLLECTIONS.has(collection)) return res.json({ error: 'unsupported collection' }, 400);
    const docs = await db.listDocuments(collection);
    return res.json({ documents: docs, total: docs.length });
  }

  if (action === 'reset_pin') {
    const recovery = String(body.recovery_code ?? '').trim().toUpperCase();
    const adesuaId = String(body.adesua_id ?? '').trim().toUpperCase();
    const newPin = String(body.new_pin ?? '').trim();

    if (!recovery) return res.json({ error: 'Enter your Recovery ID.' }, 400);
    if (!/^\d{6}$/.test(newPin)) return res.json({ error: 'New PIN must be exactly 6 digits.' }, 400);

    let matches = await db.listDocuments('profiles', [`equal("recovery_code", "${recovery}")`]);
    if (matches.length === 0) {
      matches = await db.listDocuments('profiles', [`equal("recovery_id", "${recovery}")`]);
    }
    if (adesuaId && matches.length > 0) {
      const narrowed = matches.filter((d) => String(d.adesua_id ?? '').toUpperCase() === adesuaId);
      if (narrowed.length > 0) matches = narrowed;
    }

    const profile = matches[0];
    if (!profile) return res.json({ error: 'Recovery details did not match any account.' }, 400);

    const pId = profile.$id || profile.id;
    const ok = await db.updateUserPassword(pId, `PIN_${newPin}`);
    if (!ok) return res.json({ error: 'Could not reset the PIN. Please try again.' }, 400);

    await db.updateDocument('profiles', pId, { last_seen: new Date().toISOString() });

    return res.json({ ok: true, adesua_id: profile.adesua_id ?? null });
  }

  if (action === 'upsert_document') {
    const collection = String(body.collection ?? '');
    const id = String(body.id ?? '').trim();
    const data = body.data ?? {};
    if (!COLLECTIONS.has(collection)) return res.json({ error: 'unsupported collection' }, 400);
    if (!id) return res.json({ error: 'id is required' }, 400);

    const updated = await db.updateDocument(collection, id, data);
    if (updated) return res.json({ ok: true, id, created: false });

    const created = await db.createDocument(collection, id, data);
    if (!created) return res.json({ error: db.getLastError() || 'Appwrite rejected the document.' }, 400);

    return res.json({ ok: true, id, created: true });
  }

  if (action === 'delete_document') {
    const collection = String(body.collection ?? '');
    const id = String(body.id ?? '').trim();
    if (!COLLECTIONS.has(collection)) return res.json({ error: 'unsupported collection' }, 400);
    if (!id) return res.json({ error: 'id is required' }, 400);

    const existing = await db.getDocument(collection, id);
    if (!existing) return res.json({ ok: true, id, already_absent: true });
    const ok = await db.deleteDocument(collection, id);
    if (!ok) return res.json({ error: 'Appwrite rejected the delete.' }, 400);
    return res.json({ ok: true, id, already_absent: false });
  }

  return res.json({ error: `unknown action: ${action || '(none)'}` }, 400);
};
