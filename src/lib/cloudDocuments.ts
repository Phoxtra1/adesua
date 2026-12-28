import { supabase } from '@/integrations/supabase/client';
import { legacySupabase } from '@/integrations/supabase/legacyClient';

export const cloudCollections = new Set(['profiles', 'notifications', 'platform_settings', 'verification_docs', 'books']);
const table = (collection: string) => collection as 'profiles' | 'notifications' | 'platform_settings' | 'verification_docs' | 'books';
export function cloudDocument(row: Record<string, any>) {
  const out: Record<string, any> = { ...row, $id: String(row.id), $createdAt: row.created_at, $updatedAt: row.updated_at };
  if (row.response !== undefined) out.response_json = JSON.stringify(row.response);
  return out;
}
function payload(data: Record<string, any>) {
  const out: Record<string, any> = {};
  for (const [key, value] of Object.entries(data)) {
    if (key.startsWith('$') || value === undefined || key === 'pin' || key === 'pin_hash' || key === 'pinHash') continue;
    if (key.endsWith('_json')) {
      try { out[key.slice(0, -5)] = typeof value === 'string' ? JSON.parse(value) : value; } catch { throw new Error('Invalid saved record.'); }
    } else out[key] = value;
  }
  return out;
}
// Admin data requests use the Adesua cloud functions during internal testing.
const viaOwnerDevice = () => window.location.pathname.startsWith('/admin');
async function ownerRequest(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke('cloud-data', { body });
  if (error) {
    let message = error.message;
    try { message = (await (error as any).context?.json())?.error || message; } catch { /* keep message */ }
    throw new Error(message);
  }
  if (data?.error) throw new Error(data.error);
  return data;
}
async function legacyOwnerRequest(body: Record<string, unknown>) {
  const { data, error } = await legacySupabase.functions.invoke('cloud-data', { body });
  if (error) {
    let message = error.message;
    try { message = (await (error as any).context?.json())?.error || message; } catch { /* keep message */ }
    throw new Error(message);
  }
  if (data?.error) throw new Error(data.error);
  return data;
}
function cacheKey(collection: string, userId: string | null) { return `adesua-cloud:${userId || 'public'}:${collection}`; }
export async function cloudList(collection: string, queries: string[] = []) {
  if (window.location.pathname.startsWith('/admin') && ['profiles', 'notifications'].includes(collection)) {
    const { data, error } = await supabase.functions.invoke('cloud-data', { body: {
      action: collection === 'profiles' ? 'list_users' : 'list_notifications', queries,
    } });
    if (error || data?.error) return { documents: [], total: 0, error: error || new Error(data.error) };
    let documents = data.documents || [];
    if (collection === 'profiles') for (const encoded of queries) {
      const q = JSON.parse(encoded);
      if (q.method === 'equal') documents = documents.filter((row: any) => q.values.includes(row[q.attribute === '$id' ? 'id' : q.attribute]));
    }
    return { documents, total: documents.length, error: null };
  }
  if (collection === 'platform_settings' && viaOwnerDevice()) {
    // Public SELECT is enabled by the legacy platform_settings RLS policy.
    // Read directly; writes continue through the legacy project's existing
    // server-side admin function so the old admin policy remains authoritative.
    try {
      const { data, error } = await legacySupabase.from('platform_settings').select('*');
      if (error) throw error;
      return { documents: (data || []).map(cloudDocument), total: (data || []).length, error: null };
    } catch (error) { return { documents: [], total: 0, error }; }
  }
  if (collection !== 'books' && viaOwnerDevice() && collection === 'verification_docs') {
    try {
      const data = await ownerRequest({ action: 'admin_list', collection, queries });
      return { documents: data.documents || [], total: (data.documents || []).length, error: null };
    } catch (error) { return { documents: [], total: 0, error }; }
  }
  // Published books are public catalog data, not a personal inbox. Do not
  // block their read on account verification or use a per-account copy.
  const identity = collection === 'books' ? null : (await supabase.auth.getUser()).data;
  const key = cacheKey(collection, identity?.user?.id || null);
  try {
    const source = collection === 'books' ? legacySupabase : supabase;
    let query: any = source.from(table(collection)).select('*');
    for (const encoded of queries) {
      const q = JSON.parse(encoded);
      const attr = q.attribute === '$createdAt' ? 'created_at' : q.attribute === '$id' ? 'id' : q.attribute;
      if (q.method === 'equal') query = query.in(attr, q.values);
      if (q.method === 'isNull') query = query.is(attr, null);
      if (q.method === 'orderDesc' || q.method === 'orderAsc') query = query.order(attr, { ascending: q.method === 'orderAsc' });
      if (q.method === 'limit') query = query.limit(Math.min(q.values[0], 1000));
    }
    const { data, error } = await query;
    if (error) throw error;
    const documents = (data || []).map(cloudDocument);
    // Cache a full collection only; filtered inbox calls must not replace each other.
    if (!queries.some(q => ['equal','isNull'].includes(JSON.parse(q).method))) {
      try { localStorage.setItem(key, JSON.stringify(documents)); }
      catch { /* Device storage is best effort; a successful Cloud read stays successful. */ }
    }
    return { documents, total: documents.length, error: null };
  } catch (error) {
    // Signal failed reads so the store keeps its last good filtered snapshot.
    let documents: any[] = [];
    try { documents = JSON.parse(localStorage.getItem(key) || '[]'); } catch { /* no cache */ }
    return { documents, total: documents.length, error };
  }
}
export async function cloudGet(collection: string, id: string) {
  if (collection === 'profiles' && window.location.pathname.startsWith('/admin')) {
    const result = await cloudList(collection);
    if (result.error) throw result.error;
    return result.documents.find((row: any) => row.id === id) || null;
  }
  if (collection === 'platform_settings' && viaOwnerDevice()) {
    const { data, error } = await legacySupabase.from('platform_settings').select('*').maybeSingle();
    if (error) throw error;
    return data ? cloudDocument(data) : null;
  }
  if (collection !== 'books' && viaOwnerDevice() && ['verification_docs', 'notifications'].includes(collection)) {
    const data = collection === 'notifications'
      ? await ownerRequest({ action: 'list_notifications', queries: [] }).then(d => ({ documents: (d.documents || []).filter((row: any) => row.id === id) }))
      : await ownerRequest({ action: 'admin_list', collection, queries: [JSON.stringify({ method: 'equal', attribute: '$id', values: [id] })] });
    return data.documents?.[0] || null;
  }
  const source = collection === 'books' ? legacySupabase : supabase;
  const { data, error } = await source.from(table(collection)).select('*').eq('id', collection === 'platform_settings' ? true : id).maybeSingle();
  if (error) throw error;
  return data ? cloudDocument(data) : null;
}
export async function cloudWrite(collection: string, id: string, data: Record<string, any>, create = false) {
  if (collection === 'books') throw new Error('Book publishing and editing remain on the Lovable backend. The independent app is connected to the legacy published catalogue in read-only mode.');
  const row = payload(data);
  if (collection === 'platform_settings' && viaOwnerDevice()) {
    await legacyOwnerRequest({ action: 'admin_write', collection, id, data: row, create });
    return { ...row, $id: id };
  }
  if (collection !== 'books' && viaOwnerDevice()) {
    await ownerRequest({ action: 'admin_write', collection, id, data: row, create });
    return { ...row, $id: id };
  }
  // The collection is allowlisted above; this boundary translates heterogeneous legacy rows.
  const target: any = supabase.from(table(collection));
  const query: any = create
    ? target.upsert({ ...row, id: collection === 'platform_settings' ? true : id }, { onConflict: 'id', ignoreDuplicates: collection === 'notifications' })
    : target.update(row).eq('id', collection === 'platform_settings' ? true : id).select('id');
  const { data: updated, error } = await query;
  if (error) throw error;
  if (!create && (!Array.isArray(updated) || updated.length === 0)) {
    throw new Error('Permission denied or record not found.');
  }
  return { ...row, $id: id };
}
export async function cloudDelete(collection: string, id: string) {
  if (collection === 'books') throw new Error('Book deletion remains on the Lovable backend. The independent app will not delete or migrate legacy books.');
  if (viaOwnerDevice()) { await ownerRequest({ action: 'admin_delete', collection, id }); return; }
  const { error } = await supabase.from(table(collection)).delete().eq('id', id);
  if (error) throw error;
}
