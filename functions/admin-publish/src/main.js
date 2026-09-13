const TABLES = {
  book: 'books',
  books: 'books',
  career: 'careers',
  careers: 'careers',
  school: 'schools',
  schools: 'schools',
  institution: 'schools',
  institutions: 'schools',
  opportunity: 'opportunities',
  opportunities: 'opportunities',
  scholarship: 'scholarships',
  scholarships: 'scholarships',
  announcement: 'announcements',
  announcements: 'announcements',
  settings: 'platform_settings',
  platform_settings: 'platform_settings',
};

const BOOLEAN_PUBLISH = new Set(['careers', 'schools', 'scholarships', 'opportunities']);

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

    async deleteDocument(collectionId, documentId) {
      try {
        const res = await fetch(`${endpoint}/databases/${dbId}/collections/${collectionId}/documents/${encodeURIComponent(documentId)}`, {
          method: 'DELETE',
          headers,
        });
        return res.ok || res.status === 404;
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

  const entity = String(body.entity ?? '').toLowerCase();
  const operation = String(body.operation ?? 'upsert').toLowerCase();
  const payload = { ...((body.payload ?? body.data ?? {}) || {}) };

  if (!entity) return res.json({ error: 'entity is required' }, 400);
  const table = TABLES[entity];
  if (!table) return res.json({ error: 'invalid entity type' }, 400);

  if (operation === 'delete') {
    const id = String(payload.id ?? body.id ?? '');
    if (!id) return res.json({ error: 'id is required for delete' }, 400);
    const ok = await db.deleteDocument(table, id);
    if (!ok) return res.json({ error: 'failed to delete document' }, 400);

    await db.createDocument('audit_log', null, {
      action: `delete_${entity}`,
      target: id,
      metadata_json: JSON.stringify({ entity, id }),
      created_at: new Date().toISOString(),
    });
    return res.json({ ok: true, entity, operation, id });
  }

  if (table === 'platform_settings') {
    const id = String(payload.id || 'settings_main');
    let doc = await db.getDocument('platform_settings', id);
    if (doc) {
      await db.updateDocument('platform_settings', id, payload);
    } else {
      await db.createDocument('platform_settings', id, payload);
    }
    await db.createDocument('audit_log', null, {
      action: 'update_settings',
      target: 'platform_settings',
      metadata_json: JSON.stringify(payload),
      created_at: new Date().toISOString(),
    });
    return res.json({ ok: true, entity: 'platform_settings', operation: 'update' });
  }

  if (operation === 'publish' || operation === 'unpublish') {
    const id = String(payload.id ?? body.id ?? '');
    if (!id) return res.json({ error: 'id is required' }, 400);
    const publish = operation === 'publish';
    const patch = BOOLEAN_PUBLISH.has(table)
      ? { published: publish, ...(table === 'opportunities' ? { status: publish ? 'published' : 'draft' } : {}) }
      : { status: publish ? 'published' : 'draft' };

    const updated = await db.updateDocument(table, id, patch);
    if (!updated) return res.json({ error: 'failed to update document status' }, 400);

    await db.createDocument('audit_log', null, {
      action: `${operation}_${entity}`,
      target: id,
      metadata_json: JSON.stringify({ entity, id }),
      created_at: new Date().toISOString(),
    });
    return res.json({ ok: true, entity, operation, id });
  }

  if (operation === 'draft') {
    if (BOOLEAN_PUBLISH.has(table)) payload.published = false;
    else payload.status = 'draft';
  }

  if (table === 'books') {
    delete payload.raw;
    const lessons = Array.isArray(payload.lessons) ? payload.lessons : [];
    if (payload.kind === 'adesua' && lessons.length === 0) {
      return res.json({ error: 'At least one complete lesson is required before publishing.' }, 400);
    }
  }

  const docId = String(payload.id ?? payload.$id ?? '');
  let resultDoc = null;
  if (docId) {
    resultDoc = await db.updateDocument(table, docId, payload);
  }
  if (!resultDoc) {
    resultDoc = await db.createDocument(table, docId || null, payload);
  }

  if (!resultDoc) return res.json({ error: 'Failed to save document' }, 400);

  const published = BOOLEAN_PUBLISH.has(table)
    ? payload.published === true
    : payload.status === 'published';

  const resId = resultDoc.$id || resultDoc.id || docId;

  await db.createDocument('audit_log', null, {
    action: published ? `publish_${entity}` : `save_${entity}`,
    target: String(payload.title ?? payload.name ?? resId ?? entity),
    metadata_json: JSON.stringify({ entity, id: resId, published }),
    created_at: new Date().toISOString(),
  });

  return res.json({
    ok: true,
    entity,
    operation: operation === 'draft' ? 'draft' : 'upsert',
    id: resId,
    published,
  });
};
