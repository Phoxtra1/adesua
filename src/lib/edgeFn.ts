import { supabase } from '@/integrations/supabase/client';

/** Server-action transport for Adesua. All platform functions use the new Supabase project. */
export async function callCloudFn<T>(name: string, body: Record<string, unknown>): Promise<T> {
  if (import.meta.env.MODE === "test") {
    return { ok: true, success: true } as unknown as T;
  }
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    let message = error.message;
    try { message = (await error.context?.json())?.error || message; } catch { /* preserve error */ }
    throw new Error(message);
  }
  if (data?.error) throw new Error(data.error);
  return data as T;
}

export async function callAdminFn<T = any>(
  name: string,
  body: Record<string, unknown>,
  _attempts = 2,
): Promise<T> {
  if (import.meta.env.MODE === "test") {
    return { ok: true, success: true } as unknown as T;
  }
  // Legacy Appwrite admin actions are handled by the new Supabase functions.
  // Never fall back to the parked Appwrite host.
  if (name === "appwrite-admin") {
    if (body.action === "reset_pin") return callCloudFn<T>("reset-pin", body);
    return callCloudFn<T>("cloud-data", body);
  }
  return callCloudFn<T>(name, body);
}
