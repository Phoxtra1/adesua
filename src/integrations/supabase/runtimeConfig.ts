export interface SupabaseRuntimeConfigInput {
  mode: string;
  url?: string;
  publishableKey?: string;
}

export interface SupabaseRuntimeConfig {
  url: string;
  publishableKey: string;
}

// Supabase publishable keys are designed to be included in browser applications.
// The main Adesua client always defaults to the new Supabase project.
// The legacy Lovable-linked project is configured separately in legacyClient.ts
// and is reserved for Career Center AI requests.
export const DEFAULT_SUPABASE_RUNTIME_CONFIG: SupabaseRuntimeConfig = {
  url: "https://xgiitouvyifxrjvrxokb.supabase.co",
  publishableKey: "sb_publishable_SX-xaJLuuES-mzKnW-k33A_AqO8zpYC",
};

export function resolveSupabaseRuntimeConfig(
  input: SupabaseRuntimeConfigInput,
): SupabaseRuntimeConfig {
  const url = input.url?.trim();
  const publishableKey = input.publishableKey?.trim();

  if (input.mode === "test") {
    return {
      url: url || "http://127.0.0.1:54321",
      publishableKey: publishableKey || "test-publishable-key",
    };
  }

  return {
    url: url || DEFAULT_SUPABASE_RUNTIME_CONFIG.url,
    publishableKey: publishableKey || DEFAULT_SUPABASE_RUNTIME_CONFIG.publishableKey,
  };
}
