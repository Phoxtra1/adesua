const BUCKETS = ['covers', 'materials', 'verification', 'avatars', 'portfolio', 'institution-branding'];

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

  const action = String(body.action ?? 'upload_url').toLowerCase();
  const bucket = String(body.bucket ?? 'covers');
  if (!BUCKETS.includes(bucket)) return res.json({ error: 'invalid bucket' }, 400);

  const rawPath = String(body.path ?? '').replace(/^\/+/, '');
  if (!rawPath) return res.json({ error: 'path is required' }, 400);
  if (rawPath.includes('..')) return res.json({ error: 'invalid path' }, 400);

  const storageUrl = `${endpoint}/storage/buckets/${encodeURIComponent(bucket)}/files/${encodeURIComponent(rawPath)}/view?project=${encodeURIComponent(project)}`;

  if (action === 'upload_url') {
    const uploadUrl = `${endpoint}/storage/buckets/${encodeURIComponent(bucket)}/files?project=${encodeURIComponent(project)}`;
    return res.json({ ok: true, bucket, path: rawPath, signedUrl: uploadUrl, token: 'appwrite_upload_token' });
  }

  if (action === 'read_url') {
    return res.json({ ok: true, bucket, path: rawPath, url: storageUrl });
  }

  if (action === 'delete') {
    try {
      const delRes = await fetch(`${endpoint}/storage/buckets/${encodeURIComponent(bucket)}/files/${encodeURIComponent(rawPath)}`, {
        method: 'DELETE',
        headers: {
          'X-Appwrite-Project': project,
          'X-Appwrite-Key': apiKey,
        },
      });
      return res.json({ ok: true, deleted: rawPath });
    } catch {
      return res.json({ ok: true, deleted: rawPath });
    }
  }

  return res.json({ error: 'invalid action' }, 400);
};
