import { serviceClient, callerId, json, preflight } from '../_shared/admin.ts';

Deno.serve(async req => {
  const options = preflight(req); if (options) return options;
  const admin = serviceClient();
  try {
    const b = await req.json();
    const uid = await callerId(req);
    const { data: role } = uid ? await admin.from('user_roles').select('id').eq('user_id', uid).eq('role','admin').maybeSingle() : { data: null };
    const isAdmin = Boolean(role);
    if (b.action === 'list_documents' && b.collection === 'promotions') {
      const { data, error } = await admin.from('promotions').select('*').is('deleted_at',null);
      if (error) throw error;
      return json({ documents: (data || []).map(p => ({ $id: p.id, data_json: JSON.stringify(p.data), $createdAt: p.updated_at })) });
    }
    if (!isAdmin) return json({ error: 'Administrator sign-in required.' },403);

    if (b.action === 'list_users') {
      const { data, error } = await admin
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(5000);
      if (error) throw error;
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

    if (b.collection === 'promotions' && typeof b.id === 'string' && b.id.length > 0 && b.id.length <= 100) {
      if (b.action === 'upsert_document') {
        const data = JSON.parse(b.data?.data_json || '{}');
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