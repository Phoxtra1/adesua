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

    async getSignedFileUrl(bucketId, fileId, expiresIn = 3600) {
      // Return URL for storage file
      return `${endpoint}/storage/buckets/${encodeURIComponent(bucketId)}/files/${encodeURIComponent(fileId)}/view?project=${encodeURIComponent(project)}`;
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

  try {
    if (body?.action === 'billing') {
      const [events, payments, subs, profs] = await Promise.all([
        db.listDocuments('webhook_events', ['orderDesc("$createdAt")', 'limit(100)']),
        db.listDocuments('payments', ['orderDesc("$createdAt")', 'limit(100)']),
        db.listDocuments('subscriptions', ['orderDesc("$updatedAt")', 'limit(100)']),
        db.listDocuments('profiles', ['limit(1000)']),
      ]);

      const who = new Map(profs.map((p) => [p.$id || p.id, { name: p.name || 'Unknown', email: p.email || null }]));

      const named = (rows) =>
        rows.map((r) => {
          const userId = r.user_id || r.learner_id;
          const info = userId ? who.get(userId) : null;
          return {
            ...r,
            id: r.$id || r.id,
            learner_name: info?.name ?? r.learner_name ?? '—',
            learner_email: info?.email ?? r.learner_email ?? null,
          };
        });

      const eventRows = named(events);
      const paymentRows = named(payments);
      const subRows = named(subs);

      return res.json({
        ok: true,
        events: eventRows,
        payments: paymentRows,
        subscriptions: subRows,
        summary: {
          events: eventRows.length,
          invalid_signatures: eventRows.filter((e) => !e.signature_valid).length,
          subscriptions_updated: eventRows.filter((e) => e.subscription_updated).length,
          successful_payments: paymentRows.filter((p) => p.status === 'success').length,
          pending_payments: paymentRows.filter((p) => p.status === 'pending').length,
          active_subscriptions: subRows.filter((s) => s.status === 'active').length,
        },
      });
    }

    const [profiles, roles, audit, notifications, announcements, docs, submissions, books, careers, schools, scholarships, assess, progress, insts, subs] = await Promise.all([
      db.listDocuments('profiles', ['orderDesc("$createdAt")', 'limit(1000)']),
      db.listDocuments('user_roles', ['limit(1000)']),
      db.listDocuments('audit_log', ['orderDesc("$createdAt")', 'limit(200)']),
      db.listDocuments('notifications', ['orderDesc("$createdAt")', 'limit(300)']),
      db.listDocuments('announcements', ['orderDesc("$createdAt")', 'limit(200)']),
      db.listDocuments('verification_docs', ['orderDesc("$createdAt")', 'limit(200)']),
      db.listDocuments('activity_submissions', ['orderDesc("$createdAt")', 'limit(500)']),
      db.listDocuments('books', ['limit(1000)']),
      db.listDocuments('careers', ['limit(1000)']),
      db.listDocuments('schools', ['limit(1000)']),
      db.listDocuments('scholarships', ['limit(1000)']),
      db.listDocuments('assessments', ['limit(1000)']),
      db.listDocuments('progress', ['limit(1000)']),
      db.listDocuments('institutions', ['limit(1000)']),
      db.listDocuments('subscriptions', ['limit(1000)']),
    ]);

    const since = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const byStatus = (s) => profiles.filter((r) => r.status === s).length;

    const signedDocs = {};
    for (const d of docs) {
      const uId = d.user_id || d.$id;
      const url = await db.getSignedFileUrl('verification', d.file_path || d.$id);
      (signedDocs[uId] ??= []).push({
        id: d.$id || d.id,
        name: d.file_name || d.file_path || 'Document',
        path: d.file_path || d.$id,
        url,
        uploadedAt: d.uploaded_at || d.$createdAt,
      });
    }

    const nameById = new Map(profiles.map((r) => [r.$id || r.id, r.name || 'Learner']));
    const avg = (xs) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);

    const catMap = new Map();
    for (const s of submissions) {
      const cat = s.category || 'general';
      if (!catMap.has(cat)) catMap.set(cat, []);
      catMap.get(cat).push(s);
    }

    const competencyCategories = [...catMap.entries()].map(([key, list]) => {
      const scored = list.filter((s) => typeof s.score === 'number').map((s) => s.score);
      const clues = new Map();
      for (const s of list) {
        const c = (s.case_incident || s.topic || '').trim();
        if (c) clues.set(c, (clues.get(c) ?? 0) + 1);
      }
      const topClue = [...clues.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
      return {
        key,
        label: list[0]?.category_label || key,
        accuracy: avg(scored),
        submissions: list.length,
        graded: scored.length,
        topClue,
      };
    }).sort((a, b) => b.submissions - a.submissions);

    const levelMap = new Map();
    for (const s of submissions) {
      const lvl = s.level || 'General';
      if (!levelMap.has(lvl)) levelMap.set(lvl, []);
      levelMap.get(lvl).push(s);
    }

    const competencyLevels = [...levelMap.entries()].map(([level, list]) => ({
      level,
      learners: new Set(list.map((s) => s.user_id)).size,
      submissions: list.length,
      avgScore: avg(list.filter((s) => typeof s.score === 'number').map((s) => s.score)),
    })).sort((a, b) => b.submissions - a.submissions);

    const allScores = submissions
      .filter((s) => typeof s.score === 'number')
      .map((s) => s.score);

    const recentSubmissions = submissions.slice(0, 12).map((s) => ({
      id: s.$id || s.id,
      learner: nameById.get(s.user_id) ?? 'Learner',
      level: s.level || 'General',
      category: s.category_label || s.category,
      activityType: s.activity_type,
      topic: s.topic || s.case_incident,
      score: s.score,
      evaluation: (s.evaluation || '').slice(0, 220),
      at: s.created_at || s.$createdAt,
    }));

    return res.json({
      ok: true,
      profiles,
      roles,
      audit,
      notifications,
      announcements,
      documents: signedDocs,
      competency: {
        categories: competencyCategories,
        levels: competencyLevels,
        recent: recentSubmissions,
        totalSubmissions: submissions.length,
        gradedSubmissions: allScores.length,
        averageAccuracy: avg(allScores),
        activeLearners: new Set(submissions.map((s) => s.user_id)).size,
      },
      metrics: {
        total_users: profiles.length,
        pending_users: byStatus('pending'),
        info_requested: byStatus('info_requested'),
        approved_users: byStatus('approved'),
        suspended_users: byStatus('suspended'),
        online_users: profiles.filter((r) => r.online).length,
        new_users_7d: profiles.filter((r) => Date.parse(r.created_at || r.$createdAt) > since).length,
        books_total: books.length,
        books_published: books.filter((b) => b.status === 'published').length,
        careers_published: careers.filter((c) => c.published).length,
        schools_published: schools.filter((c) => c.published).length,
        scholarships_published: scholarships.filter((c) => c.published).length,
        announcements_published: announcements.filter((a) => a.status === 'published').length,
        unread_admin_notifications: notifications.filter((n) => n.to_admin && !n.read).length,
        assessments_taken: assess.length,
        lessons_completed: progress.reduce((sum, r) => sum + (r.completed_lessons ?? 0), 0),
        institutions_total: insts.length,
        active_subscriptions: subs.filter((s) => s.status === 'active').length,
      },
    });
  } catch (e) {
    return res.json({ error: e instanceof Error ? e.message : 'unexpected error' }, 500);
  }
};
