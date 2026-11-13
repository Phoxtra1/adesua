import { supabase } from '@/integrations/supabase/client';

export async function cloudAccountRequest(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke('cloud-accounts', { body });
  if (error) {
    let message = error.message;
    try { const payload = await error.context?.json(); message = payload?.error || message; } catch { /* retain transport error */ }
    throw new Error(message);
  }
  if (data?.error || !data?.session || !data?.profile) throw new Error(data?.error || 'Account session was not created.');
  const { error: sessionError } = await supabase.auth.setSession({ access_token: data.session.access_token, refresh_token: data.session.refresh_token });
  if (sessionError) throw sessionError;
  return data as { profile: Record<string, any>; isAdmin: boolean };
}