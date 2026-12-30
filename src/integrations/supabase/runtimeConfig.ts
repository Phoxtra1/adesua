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
// Keep the main client on Lovable Cloud when deployment variables are absent.
// The retired connection does not hold the platform settings needed by Career Center.
// Only the public URL and publishable key are included here.
export const DEFAULT_SUPABASE_RUNTIME_CONFIG: SupabaseRuntimeConfig = {
  url: "https://oktygrjgcipplasmxxzp.supabase.co",
  publishableKey: "sb_publishable_jFz8rlTjjtuh8d20WUeewQ_DEytoju_",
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
