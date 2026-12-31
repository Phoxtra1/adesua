import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';

const send = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const pinSchema = z.string().regex(/^\d{6}$/);
const registration = z.object({ action: z.literal('register'), adesuaId: z.string().regex(/^AS-[A-Z0-9]{3}-[A-Z0-9]{4}$/), recoveryId: z.string().regex(/^RC-[A-Z0-9]{3}-[A-Z0-9]{4}$/), pin: pinSchema, name: z.string().trim().min(1).max(200), institution: z.string().max(300), level: z.enum(['JHS','SHS','Tertiary','Professional']), docId: z.string().min(1).max(100) });
const login = z.object({ action: z.literal('login'), adesuaId: z.string().min(3).max(40), pin: pinSchema });

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const anon = Deno.env.get('SUPABASE_ANON_KEY');
  if (!url || !key || !anon) return send({ error: 'Account service unavailable' }, 503);
  const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  try {
    const raw = await req.json();
    const parsed = z.discriminatedUnion('action', [registration, login]).safeParse(raw);
    if (!parsed.success) return send({ error: 'Check your account details and six-digit PIN.' }, 400);
    const b = parsed.data;
    const identity = b.adesuaId.trim().toUpperCase();
    // Shared, durable rate limit; no plaintext PINs or credentials are logged/stored.
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0] || 'unknown';
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${ip}:${b.action}`));
    const bucket = Array.from(new Uint8Array(digest), v => v.toString(16).padStart(2, '0')).join('');
    const { data: allowed, error: limitError } = await admin.rpc('consume_account_attempt', { _key: bucket });
    if (limitError || !allowed) return send({ error: 'Please wait a few minutes before trying again.' }, 429);
    const { data: removed } = await admin.from('account_tombstones').select('adesua_id').eq('adesua_id', identity).maybeSingle();
    if (removed) return send({ error: 'This account is no longer active.' }, 403);
    let { data: profile, error: lookupError } = await admin.from('profiles').select('*').eq('adesua_id', identity).maybeSingle();
    if (lookupError) throw lookupError;
    const auth = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
    const password = `PIN_${b.pin}`;
    if (b.action === 'register' && !profile) {
      const email = `adesua_${identity.toLowerCase().replace(/[^a-z0-9]/g, '')}@adesua.app`;
      // ID/PIN-only accounts have no inbox; confirmation applies only to this server-created synthetic identity.
      const { data: created, error } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          adesua_id: identity,
          recovery_code: b.recoveryId,
          name: b.name,
          institution_name: b.institution,
          level: b.level,
          account_type: 'individual',
        },
      });
      if (error || !created.user) {
        return send({ error: 'Account creation could not finish. Retry with the same IDs.' }, 400);
      }

      // Persist the pending profile explicitly instead of relying only on the
      // auth.users trigger. This is the row consumed by the admin approval page.
      const { data: savedProfile, error: profileError } = await admin
        .from('profiles')
        .upsert({
          id: created.user.id,
          adesua_id: identity,
          recovery_code: b.recoveryId,
          email,
          name: b.name,
          institution_name: b.institution,
          level: b.level,
          career_assessment_required: b.level === 'JHS' || b.level === 'SHS',
          account_type: 'individual',
          status: 'pending',
          plan: 'none',
        }, { onConflict: 'id' })
        .select('*')
        .single();
      if (profileError || !savedProfile) throw profileError || new Error('Pending profile could not be saved.');

      // Make the standard learner role durable even if the profile trigger
      // was not deployed with the latest schema.
      const { error: roleError } = await admin
        .from('user_roles')
        .upsert({ user_id: created.user.id, role: 'user' }, { onConflict: 'user_id,role' });
      if (roleError) throw roleError;

      profile = savedProfile;
    }
    if (!profile?.email) return send({ error: 'Adesua ID or PIN is incorrect. Accounts stored only in the switched-off service cannot yet be recovered.' }, 401);
    const { data, error } = await auth.auth.signInWithPassword({ email: profile.email, password });
    if (error || !data.session) return send({ error: 'Adesua ID or PIN is incorrect.' }, 401);
    // Existing IDs are never overwritten by a retry or a device-local account.
    const { data: roles, error: roleError } = await admin.from('user_roles').select('role').eq('user_id', profile.id);
    if (roleError) throw roleError;
    return send({ session: data.session, profile, isAdmin: roles?.some(r => r.role === 'admin') === true });
  } catch {
    return send({ error: 'Account service could not complete the request. Your device copy is unchanged.' }, 500);
  }
});