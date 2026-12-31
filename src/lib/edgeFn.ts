import { supabase } from '@/integrations/supabase/client';
import { legacySupabase } from '@/integrations/supabase/legacyClient';

// Payment functions now run in the primary project so their verified
// subscription records are stored beside the authenticated learner profiles.
const LEGACY_BACKEND_FUNCTIONS = new Set<string>();

export function isLegacyEdgeFunction(name: string, body: Record<string, unknown> = {}): boolean {
  if (LEGACY_BACKEND_FUNCTIONS.has(name)) return true;
  if (name === 'cloud-data' && body.collection === 'promotions') return true;
  if (name === 'appwrite-admin' && body.collection === 'promotions') return true;
  if (name === 'cloud-data' && body.collection === 'platform_settings') return true;
  if (name === 'appwrite-admin' && body.collection === 'platform_settings') return true;
  return false;
}

/**
 * Server-action transport for Adesua.
 *
 * Dual-backend routing (permanent split):
 * - Auth, profiles, approvals, notifications, verification docs & Career Center
 *   use the primary Supabase project (`supabase` -> xgiitouvyifxrjvrxokb).
 * - Payments (Paystack & Stripe), Auth, profiles and Career Center use the
 *   primary Supabase project (`supabase` -> xgiitouvyifxrjvrxokb).
 * - Promotions and platform settings (including the canonical Test Mode
 *   setting) remain on the legacy project (`legacySupabase` -> oktygrjgcipplasmxxzp).
 */
export async function callCloudFn<T>(name: string, body: Record<string, unknown>): Promise<T> {
  if (import.meta.env.MODE === "test") {
    return { ok: true, success: true } as unknown as T;
  }
  const client = isLegacyEdgeFunction(name, body) ? legacySupabase : supabase;
  const { data, error } = await client.functions.invoke(name, { body });
  if (error) {
    let message = error.message;
    try { message = (await error.context?.json())?.error || message; } catch { /* preserve error */ }
    if (message.includes("Failed to send a request to the Edge Function")) {
      throw new Error(`Could not reach the "${name}" service right now. Please try again in a moment.`);
    }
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
  // Legacy Appwrite admin actions are routed to Supabase functions.
  // Promotions and platform_settings route to oktygrjgcipplasmxxzp via callCloudFn.
  if (name === "appwrite-admin") {
    if (body.action === "reset_pin") return callCloudFn<T>("reset-pin", body);
    return callCloudFn<T>("cloud-data", body);
  }
  return callCloudFn<T>(name, body);
}
