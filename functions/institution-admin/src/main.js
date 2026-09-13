const STATUSES = new Set(['pending', 'approved', 'suspended', 'rejected']);
const PLANS = new Set(['none', 'basic', 'growth', 'pro']);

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

  const action = String(body.action ?? 'list').toLowerCase();

  if (action === 'list') {
    const [institutions, members] = await Promise.all([
      db.listDocuments('institutions', ['orderDesc("$createdAt")', 'limit(500)']),
      db.listDocuments('institution_members', ['limit(2000)']),
    ]);

    const rows = institutions.map((inst) => {
      const instId = inst.$id || inst.id;
      const mine = members.filter((m) => m.institution_id === instId);
      const learners = mine.filter((m) => m.role === 'institution_learner').length;
      const expired = inst.license_expires_at ? new Date(inst.license_expires_at) < new Date() : false;
      const seats = Number(inst.license_seats ?? 0);
      return {
        ...inst,
        id: instId,
        seats_used: learners,
        seats_remaining: seats > 0 ? Math.max(seats - learners, 0) : null,
        unlimited: seats === 0,
        expired,
        admins: mine.filter((m) => m.role === 'institution_admin').length,
        staff: mine.filter((m) => m.role === 'institution_staff').length,
        learners,
        license_active: inst.status === 'approved' && !expired && (seats === 0 || learners < seats),
      };
    });

    return res.json({ ok: true, institutions: rows });
  }

  const institutionId = String(body.institution_id ?? '');
  if (!institutionId) return res.json({ error: 'institution_id is required' }, 400);

  if (action === 'members') {
    const members = await db.listDocuments('institution_members', [`equal("institution_id", "${institutionId}")`]);
    const profiles = await db.listDocuments('profiles', ['limit(1000)']);
    const profMap = new Map(profiles.map((p) => [p.$id || p.id, p]));

    const result = members.map((m) => ({
      ...m,
      id: m.$id || m.id,
      profiles: profMap.get(m.user_id) || null,
    }));

    return res.json({ ok: true, members: result });
  }

  if (action === 'delete') {
    const inst = await db.getDocument('institutions', institutionId);
    const members = await db.listDocuments('institution_members', [`equal("institution_id", "${institutionId}")`]);
    for (const m of members) {
      await db.deleteDocument('institution_members', m.$id || m.id);
    }
    await db.deleteDocument('institutions', institutionId);

    await db.createDocument('audit_log', null, {
      action: 'delete_institution',
      target: inst?.name ?? institutionId,
      metadata_json: JSON.stringify({ institution_id: institutionId }),
      created_at: new Date().toISOString(),
    });
    return res.json({ ok: true, deleted: true });
  }

  if (action === 'set_license' || action === 'set_status') {
    const patch = { updated_at: new Date().toISOString() };

    if (body.status !== undefined && body.status !== null) {
      const status = String(body.status);
      if (!STATUSES.has(status)) return res.json({ error: 'invalid status' }, 400);
      patch.status = status;
    }
    if (body.plan !== undefined && body.plan !== null) {
      const plan = String(body.plan);
      if (!PLANS.has(plan)) return res.json({ error: 'invalid plan' }, 400);
      patch.plan = plan;
    }
    if (body.seats !== undefined && body.seats !== null) {
      const seats = Number(body.seats);
      if (!Number.isInteger(seats) || seats < 0) return res.json({ error: 'seats must be a whole number (0 = unlimited)' }, 400);
      patch.license_seats = seats;
    }
    if (body.expires_at !== undefined) {
      patch.license_expires_at = body.expires_at ? String(body.expires_at) : null;
    }

    const updatedInst = await db.updateDocument('institutions', institutionId, patch);
    if (!updatedInst) return res.json({ error: 'institution not found' }, 404);

    const members = await db.listDocuments('institution_members', [
      `equal("institution_id", "${institutionId}")`,
      `equal("role", "institution_admin")`,
    ]);

    if (patch.status) {
      if (updatedInst.created_by) {
        await db.updateDocument('profiles', updatedInst.created_by, { status: patch.status });
      }
      for (const m of members) {
        if (m.user_id) await db.updateDocument('profiles', m.user_id, { status: patch.status });
      }
    }

    const title = patch.status ? `Institution ${String(patch.status)}` : 'Institution licence updated';
    const bodyText = patch.status
      ? `${updatedInst.name} is now ${String(patch.status)} on Adesua.`
      : `Your licence was updated: plan ${updatedInst.plan}, ${updatedInst.license_seats === 0 ? 'unlimited' : updatedInst.license_seats} learner seats.`;

    for (const m of members) {
      if (m.user_id) {
        await db.createDocument('notifications', null, {
          user_id: m.user_id,
          kind: 'system',
          title,
          body: bodyText,
          read: false,
          created_at: new Date().toISOString(),
        });
      }
    }

    await db.createDocument('audit_log', null, {
      action: 'institution_license',
      target: updatedInst.name || institutionId,
      metadata_json: JSON.stringify({ institution_id: institutionId, ...patch }),
      created_at: new Date().toISOString(),
    });

    return res.json({ ok: true, institution: updatedInst });
  }

  return res.json({ error: 'invalid action' }, 400);
};
