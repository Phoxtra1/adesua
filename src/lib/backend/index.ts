import type { IBackendAdapter, BackendDriver } from "./types";
import { SupabaseAdapter } from "./SupabaseAdapter";
import { AppwriteAdapter } from "./AppwriteAdapter";

/**
 * ============================================================================
 * ADESUA PLATFORM BACKEND MIGRATION REGISTRY
 * ============================================================================
 * To switch the active backend provider with 1-click without changing any UI
 * code or crashing components, update ACTIVE_BACKEND_DRIVER below:
 *
 * Options:
 *   - "supabase"  (Current production Supabase driver)
 *   - "appwrite"  (Phoxtra Cloud Native Appwrite driver)
 * ============================================================================
 */
export const ACTIVE_BACKEND_DRIVER: BackendDriver = "supabase";

const adapterRegistry: Record<BackendDriver, IBackendAdapter> = {
  supabase: new SupabaseAdapter(),
  appwrite: new AppwriteAdapter(),
  mock: new SupabaseAdapter(),
};

/**
 * Resolves the active backend adapter instance.
 */
export function getBackendAdapter(driver: BackendDriver = ACTIVE_BACKEND_DRIVER): IBackendAdapter {
  return adapterRegistry[driver] ?? adapterRegistry.supabase;
}

/** Default global backend adapter instance */
export const backend = getBackendAdapter();

export * from "./types";
export * from "./SupabaseAdapter";
export * from "./AppwriteAdapter";
