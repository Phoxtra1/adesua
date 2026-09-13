const STATUSES = ['pending', 'info_requested', 'approved', 'rejected', 'suspended'];

const TITLES = {
  pending: 'Account under review',
  info_requested: 'Additional information required',
  approved: 'Account approved',
  rejected: 'Account not approved',
  suspended: 'Account suspended',
};
const BODIES = {
  pending: 'Your account has been returned to review.',
  info_requested: 'An administrator needs more information before approving your account.',
  approved: 'Your account has been approved. Your dashboard is now open.',
  rejected: 'An administrator could not approve your application.',
  suspended: 'Your account has been suspended. Contact support for assistance.',
};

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

  const action = String(body.action ?? '').toLowerCase();
  const userId = String(body.user_id ?? '');
  const statusInput = String(body.status ?? '').toLowerCase();
  const note = body.note ? String(body.note) : body.message ? String(body.message) : null;

  if (!userId) return res.json({ error: 'user_id is required' }, 400);

  let profile = await db.getDocument('profiles', userId);
  if (!profile) {
    const list = await db.listDocuments('profiles', [`equal("adesua_id", "${userId.toUpperCase()}")`]);
    profile = list[0] || null;
  }

  if (!profile && !(action === 'delete_user' || action === 'delete')) {
    return res.json({ error: 'user not found' }, 404);
  }

  const targetId = profile?.$id || profile?.id || userId;

  if (action === 'update_profile') {
    const patch = { ...((body.patch ?? {}) || {}) };
    delete patch.id;
    delete patch.$id;
    delete patch.adesua_id;
    delete patch.recovery_code;
    if (!Object.keys(patch).length) return res.json({ ok: true, user_id: targetId, unchanged: true });

    await db.updateDocument('profiles', targetId, {
      ...patch,
      updated_at: new Date().toISOString(),
    });

    await db.createDocument('audit_log', null, {
      action: 'update_profile',
      target: profile?.name ?? userId,
      metadata_json: JSON.stringify({ user_id: targetId, patch }),
      created_at: new Date().toISOString(),
    });
    return res.json({ ok: true, user_id: targetId });
  }

  if (action === 'set_role') {
    const role = String(body.role ?? '');
    if (!['admin', 'moderator', 'user'].includes(role)) {
      return res.json({ error: 'invalid role' }, 400);
    }
    const grant = body.grant !== false;
    if (grant) {
      const existingRoles = await db.listDocuments('user_roles', [`equal("user_id", "${targetId}")`, `equal("role", "${role}")`]);
      if (existingRoles.length === 0) {
        await db.createDocument('user_roles', null, { user_id: targetId, role });
      }
    } else {
      const existingRoles = await db.listDocuments('user_roles', [`equal("user_id", "${targetId}")`, `equal("role", "${role}")`]);
      for (const r of existingRoles) {
        await db.deleteDocument('user_roles', r.$id);
      }
    }

    await db.createDocument('audit_log', null, {
      action: grant ? 'grant_role' : 'revoke_role',
      target: profile?.name ?? userId,
      metadata_json: JSON.stringify({ user_id: targetId, role }),
      created_at: new Date().toISOString(),
    });
    return res.json({ ok: true, user_id: targetId, role, granted: grant });
  }

  if (action === 'delete_user' || action === 'delete') {
    if (!targetId) {
      return res.json({ ok: true, user_id: targetId, deleted: true, already_absent: true });
    }
    await db.deleteUser(targetId);
    await db.deleteDocument('profiles', targetId);

    await db.createDocument('audit_log', null, {
      action: 'delete_user',
      target: profile?.name ?? userId,
      metadata_json: JSON.stringify({ user_id: targetId }),
      created_at: new Date().toISOString(),
    });
    return res.json({ ok: true, user_id: targetId, deleted: true });
  }

  if (action === 'request_info' || action === 'request_user_info') {
    const message = note || 'Additional information required for verification.';
    await db.updateDocument('profiles', targetId, {
      status: 'info_requested',
      updated_at: new Date().toISOString(),
    });

    const notif = await db.createDocument('notifications', null, {
      user_id: targetId,
      kind: 'verification',
      title: 'Additional information required',
      body: message,
      needs_response: true,
      read: false,
      created_at: new Date().toISOString(),
    });

    await db.createDocument('audit_log', null, {
      action: 'request_info',
      target: profile?.name ?? userId,
      metadata_json: JSON.stringify({ user_id: targetId, message }),
      created_at: new Date().toISOString(),
    });

    return res.json({
      ok: true,
      user_id: targetId,
      status: 'info_requested',
      notification_id: notif?.$id || notif?.id,
    });
  }

  const newStatus = STATUSES.includes(statusInput)
    ? statusInput
    : STATUSES.includes(action)
    ? action
    : 'approved';

  await db.updateDocument('profiles', targetId, {
    status: newStatus,
    updated_at: new Date().toISOString(),
  });

  await db.createDocument('notifications', null, {
    user_id: targetId,
    kind: 'system',
    title: TITLES[newStatus] || 'Account status updated',
    body: note ?? BODIES[newStatus] ?? 'Your account status was updated.',
    read: false,
    created_at: new Date().toISOString(),
  });

  await db.createDocument('audit_log', null, {
    action: `set_status_${newStatus}`,
    target: profile?.name ?? userId,
    metadata_json: JSON.stringify({ user_id: targetId, note, previous: profile?.status, persisted_status: newStatus }),
    created_at: new Date().toISOString(),
  });

  return res.json({ ok: true, user_id: targetId, status: newStatus });
};
