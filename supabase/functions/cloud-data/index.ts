import { serviceClient, hasAdminAccess, json, preflight } from '../_shared/admin.ts';
import { exchangePrivateLink } from '../_shared/private-admin.ts';
import { z } from 'npm:zod@3';

Deno.serve(async req => {
  const options = preflight(req); if (options) return options;
  const admin = serviceClient();
  try {
    const parsed = z.object({ action: z.string().min(1).max(80), key: z.string().min(32).max(512).optional(), collection: z.string().max(80).optional(), id: z.string().max(100).optional(), user_id: z.string().max(100).optional(), data: z.record(z.unknown()).optional(), queries: z.array(z.string().max(1000)).max(20).optional(), create: z.boolean().optional() }).safeParse(await req.json());
    if (!parsed.success) return json({ error: 'Invalid request.' }, 400);
    const b = parsed.data;
    // The SPA uses this check before rendering any /admin route. The helper
    // validates a private owner session or a real Supabase Auth user with the
    // administrator role; browser flags are never trusted.
    if (b.action === 'admin_session_check') {
      const authorized = await hasAdminAccess(req, admin);
      return json({ authorized }, authorized ? 200 : 403);
    }

    if (b.action === 'admin_link_exchange') {
      if (!b.key) return json({ error: 'Invalid private link.' }, 400);
      const result = await exchangePrivateLink(admin, b.key, Deno.env.get('ADMIN_LINK_KEY'), req.headers.get('cf-connecting-ip') || 'none');
      return json(result, result.status);
    }
    if (b.action === 'list_documents' && b.collection === 'promotions') {
      const { data, error } = await admin.from('promotions').select('*').is('deleted_at',null);
      if (error) throw error;
      return json({ documents: (data || []).map(p => ({ $id: p.id, data_json: JSON.stringify(p.data), $createdAt: p.updated_at })) });
    }
    if (!await hasAdminAccess(req, admin)) return json({ error: 'Private admin access is unavailable.' },403);

    if (b.action === 'list_users') {
      const data: Record<string, unknown>[] = [];
      for (let offset = 0;;) {
        const { data: page, error } = await admin.from('profiles').select('id,adesua_id,email,name,institution_name,level,account_type,status,plan,photo_url,bio,skills,goals,career_interests,language,last_seen,online,created_at,updated_at').order('created_at', { ascending: false }).order('id').range(offset, offset + 499);
        if (error) throw error;
        if (!page?.length) break;
        data.push(...page); offset += page.length;
      }
      return json({
        documents: (data || []).map((profile) => ({
          ...profile,
          $id: profile.id,
          $createdAt: profile.created_at,
          $updatedAt: profile.updated_at,
        })),
        total: (data || []).length,
      });
    }

    if (b.action === 'list_notifications') {
      let query: any = admin.from('notifications').select('*').order('created_at', { ascending: false }).order('id').limit(1000);
      for (const encoded of b.queries || []) {
        const q = JSON.parse(encoded);
        if (q.method === 'equal' && ['user_id','from_user_id','to_admin'].includes(q.attribute) && Array.isArray(q.values)) query = query.in(q.attribute, q.values);
        else if (q.method === 'limit' && Number.isInteger(q.values?.[0])) query = query.limit(Math.min(Math.max(q.values[0], 1), 1000));
      }
      const { data, error } = await query;
      if (error) throw error;
      return json({ documents: (data || []).map((row: any) => ({ ...row, $id: row.id, $createdAt: row.created_at, $updatedAt: row.created_at, response_json: row.response ? JSON.stringify(row.response) : undefined })) });
    }

    // The linked owner device has no personal account, so the management screens'
    // reads and saves for these tables are performed here after the access check.
    const managed = ['profiles', 'notifications', 'platform_settings', 'verification_docs', 'books'];
    if (['admin_list', 'admin_write', 'admin_delete'].includes(b.action)) {
      if (!b.collection || !managed.includes(b.collection)) return json({ error: 'Invalid request.' }, 400);
      const key = (attribute: string) => attribute === '$id' ? 'id' : attribute === '$createdAt' ? 'created_at' : attribute === '$updatedAt' ? 'updated_at' : attribute;
      const column = /^[a-z_]{1,60}$/;
      if (b.action === 'admin_list') {
        if (b.collection === 'profiles') return json({ error: 'Invalid request.' }, 400);
        const filters = (b.queries || []).map(q => JSON.parse(q));
        const cap = Math.min(Math.max(Number(filters.find(q => q.method === 'limit')?.values?.[0]) || 5000, 1), 5000);
        const rows: any[] = [];
        while (rows.length < cap) {
          let query: any = admin.from(b.collection).select('*');
          let ordered = false;
          for (const q of filters) {
            const attr = key(String(q.attribute || ''));
            if (!['equal', 'isNull', 'orderDesc', 'orderAsc'].includes(q.method) || !column.test(attr)) continue;
            if (q.method === 'equal' && Array.isArray(q.values)) query = query.in(attr, q.values);
            if (q.method === 'isNull') query = query.is(attr, null);
            if (q.method === 'orderDesc' || q.method === 'orderAsc') { query = query.order(attr, { ascending: q.method === 'orderAsc' }); ordered = true; }
          }
          if (!ordered && b.collection !== 'platform_settings') query = query.order('id');
          const size = Math.min(200, cap - rows.length);
          const { data: page, error } = await query.range(rows.length, rows.length + size - 1);
          if (error) throw error;
          rows.push(...(page || []));
          if (!page || page.length < size) break;
        }
        return json({ documents: rows.map((row: any) => ({ ...row, $id: String(row.id), $createdAt: row.created_at, $updatedAt: row.updated_at, ...(row.response !== undefined ? { response_json: JSON.stringify(row.response) } : {}) })) });
      }
      if (typeof b.id !== 'string' || !b.id) return json({ error: 'Invalid request.' }, 400);
      const id = b.collection === 'platform_settings' ? true : b.id;
      if (b.action === 'admin_delete') {
        if (!['notifications', 'books', 'verification_docs'].includes(b.collection)) return json({ error: 'Invalid request.' }, 400);
        const { error } = await admin.from(b.collection).delete().eq('id', id);
        if (error) throw error;
        return json({ ok: true });
      }
      const row: Record<string, unknown> = { ...(b.data || {}) };
      for (const name of Object.keys(row)) if (!column.test(name)) delete row[name];
      delete row.id;
      // Identity and recovery fields are never editable from a management screen.
      if (b.collection === 'profiles') for (const name of ['adesua_id', 'recovery_code', 'device_registration_id']) delete row[name];
      if (b.create && b.collection !== 'profiles' && b.collection !== 'platform_settings') {
        const { error } = await admin.from(b.collection).upsert({ ...row, id }, { onConflict: 'id', ignoreDuplicates: b.collection === 'notifications' });
        if (error) return json({ error: error.message }, 400);
        return json({ ok: true });
      }
      const { data: updated, error } = await admin.from(b.collection).update(row).eq('id', id).select('id');
      if (error) return json({ error: error.message }, 400);
      if (!updated?.length) return json({ error: 'This record could not be found.' }, 404);
      return json({ ok: true });
    }

    if (b.collection === 'promotions' && typeof b.id === 'string' && b.id.length > 0 && b.id.length <= 100) {
      if (b.action === 'upsert_document') {
        const data = JSON.parse(typeof b.data?.data_json === 'string' ? b.data.data_json : '{}');
        if (!['EXAMINER','CAREER_DEVELOPMENT'].includes(data.product) || !Number.isFinite(data.discount_percent) || data.discount_percent < 0 || data.discount_percent > 100) return json({ error: 'Invalid subscription promotion.' },400);
        const { data: existing } = await admin.from('promotions').select('deleted_at').eq('id',b.id).maybeSingle();
        if (existing?.deleted_at) return json({ error: 'This promotion has been removed. Create a new promotion.' },409);
        const { error } = await admin.from('promotions').upsert({ id:b.id, data, updated_at:new Date().toISOString() }); if(error) throw error;
        return json({ ok:true });
      }
      if (b.action === 'delete_document') {
        const { error } = await admin.from('promotions').upsert({ id:b.id, data:{}, deleted_at:new Date().toISOString() }); if(error) throw error;
        return json({ ok:true });
      }
    }
    if (b.action === 'delete_user' || (b.action === 'delete_document' && b.collection === 'profiles')) {
      const id = b.user_id || b.id;
      if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) return json({error:'This account is not yet available in Lovable Cloud.'},400);
      const { data: profile, error: lookup } = await admin.from('profiles').select('adesua_id').eq('id',id).maybeSingle(); if(lookup) throw lookup;
      if (profile) { const { error } = await admin.from('account_tombstones').upsert({adesua_id:profile.adesua_id}); if(error) throw error; }
      const { error } = await admin.auth.admin.deleteUser(id); if(error) throw error;
      return json({ok:true});
    }
    return json({error:'This action has not yet moved to Lovable Cloud.'},400);
  } catch { return json({error:'The change could not be saved. Your device copy is retained.'},500); }
});