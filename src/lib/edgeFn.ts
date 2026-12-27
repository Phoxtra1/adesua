import { appwrite } from "@/lib/appwrite";
import { supabase } from '@/integrations/supabase/client';
import { privateAdminHeaders } from './adminSession';

/**
 * Server-action transport for Adesua.
 *
 * Directs functions to Supabase Cloud, falling back to Appwrite if needed.
 */
async function callAppwriteFn<T>(name: string, body: Record<string, unknown>): Promise<T> {
  if (import.meta.env.MODE === "test") {
    return { ok: true, success: true } as unknown as T;
  }
  const res = await appwrite.functions.createExecution(name, JSON.stringify(body ?? {}));
  let payload: any = null;
  try {
    payload = res.responseBody ? JSON.parse(res.responseBody) : null;
  } catch {
    payload = null;
  }
  if (payload && payload.error) throw new Error(String(payload.error));
  if (res.status === "completed" && payload !== null) return payload as T;
  throw new Error(payload?.error || res.responseBody || `Appwrite function ${name} execution failed`);
}

export async function callCloudFn<T>(name: string, body: Record<string, unknown>): Promise<T> {
  if (import.meta.env.MODE === "test") {
    return { ok: true, success: true } as unknown as T;
  }
  const { data, error } = await supabase.functions.invoke(name, { body, headers: privateAdminHeaders() });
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
  attempts = 2,
): Promise<T> {
  if (import.meta.env.MODE === "test") {
    return { ok: true, success: true } as unknown as T;
  }
  if (name === 'appwrite-admin' && body.action === 'list_users') return callCloudFn<T>('approve-user', body);
  if (name === 'appwrite-admin' && (body.collection === 'promotions' || body.action === 'delete_user' || (body.collection === 'profiles' && body.action === 'delete_document'))) return callCloudFn<T>('cloud-data', body);
  if (name === 'appwrite-admin' && body.action === 'reset_pin') return callCloudFn<T>('reset-pin', body);
  if (name !== 'appwrite-admin') return callCloudFn<T>(name, body);
  let lastMessage = "";
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await callAppwriteFn<T>(name, body);
    } catch (error: any) {
      lastMessage = error?.message || String(error);
      try {
        return await callCloudFn<T>('cloud-data', body);
      } catch { /* preserve error */ }
    }
    if (attempt < attempts) await new Promise((resolve) => setTimeout(resolve, 200 * attempt));
  }
  throw new Error(lastMessage || `Request to Appwrite function ${name} failed`);
}
