import { supabase } from '@/integrations/supabase/client';

const SESSION_KEY = 'adesua-private-admin-session';
let opening: Promise<void> | null = null;

export function privateAdminToken(): string | null {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    if (session && /^[a-f0-9]{64}$/.test(session.token) && Date.parse(session.expiresAt) > Date.now()) return session.token;
    localStorage.removeItem(SESSION_KEY);
  } catch { /* Unavailable or invalid device storage grants nothing. */ }
  return null;
}

export function privateAdminHeaders(): Record<string, string> {
  const token = privateAdminToken();
  return token ? { 'x-admin-session': token } : {};
}

export function initializePrivateAdmin(): Promise<void> {
  if (opening) return opening;
  if (!window.location.pathname.startsWith('/admin')) return Promise.resolve();
  const params = new URLSearchParams(window.location.hash.slice(1));
  const key = params.get('admin-key');
  if (!key) return Promise.resolve();
  // Remove the credential before any async work; it must not remain in the URL.
  window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
  opening = (async () => {
    const { data, error } = await supabase.functions.invoke('cloud-data', {
      body: { action: 'admin_link_exchange', key },
    });
    if (error || data?.error || !data?.token || !data?.expiresAt) throw new Error('The private admin link could not be opened.');
    localStorage.setItem(SESSION_KEY, JSON.stringify({ token: data.token, expiresAt: data.expiresAt }));
    window.dispatchEvent(new Event('adesua:admin-session'));
  })().finally(() => { opening = null; });
  return opening;
}