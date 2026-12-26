// Opaque credentials are verified against server-only rows, never browser flags.
export async function digest(value: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
}

export async function sameSecret(actual: string, expected: string): Promise<boolean> {
  const a = await digest(actual);
  const b = await digest(expected);
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

export async function validPrivateSession(admin: any, token: string | null, key: string | undefined): Promise<boolean> {
  if (!key || key.length < 32 || !token || !/^[a-f0-9]{64}$/.test(token)) return false;
  const { data, error } = await admin.from('admin_device_sessions')
    .select('key_version,expires_at').eq('token_hash', await digest(token)).maybeSingle();
  return !error && !!data && data.key_version === await digest(key)
    && Date.parse(data.expires_at) > Date.now();
}

export async function exchangePrivateLink(admin: any, supplied: string, key: string | undefined, address: string) {
  if (!key || key.length < 32) return { error: 'The private admin link has not been configured.', status: 503 };
  const addressKey = `admin-link:${address}`;
  for (const [attemptKey, limit, window] of [[addressKey, 30, '15 minutes'], ['admin-link:all', 3000, '1 hour']] as const) {
    const { data, error } = await admin.rpc('take_admin_link_attempt', { _key: attemptKey, _limit: limit, _window: window });
    if (error || data !== true) return { error: 'Unable to open this private link. Please try again later.', status: 429 };
  }
  if (!await sameSecret(supplied, key)) return { error: 'This private link is not valid.', status: 403 };
  const token = Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, '0')).join('');
  const expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
  const { error } = await admin.from('admin_device_sessions').insert({
    token_hash: await digest(token), key_version: await digest(key), expires_at: expiresAt,
  });
  if (error) return { error: 'The private device session could not be saved.', status: 500 };
  await admin.from('admin_link_attempts').delete().eq('key', addressKey);
  await admin.rpc('return_admin_link_attempt', { _key: 'admin-link:all' });
  return { token, expiresAt, status: 200 };
}