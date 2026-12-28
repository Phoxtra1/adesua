import { createClient } from '@supabase/supabase-js';

// Public-only connection to the Lovable-linked project. Never use this client
// for privileged writes; the legacy project retains its own backend functions.
const LEGACY_SUPABASE_URL =
  import.meta.env.VITE_LEGACY_SUPABASE_URL || 'https://oktygrjgcipplasmxxzp.supabase.co';
const LEGACY_SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_LEGACY_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_jFz8rlTjjtuh8d20WUeewQ_DEytoju_';

export const legacySupabase = createClient(
  LEGACY_SUPABASE_URL,
  LEGACY_SUPABASE_PUBLISHABLE_KEY,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  },
);
