/**
 * Stub Supabase client — replace with real credentials when connecting to Lovable Cloud.
 */
const supabase = {
  from: (table: string) => ({
    select: (columns?: string) => ({
      eq: (col: string, val: any) => ({
        order: (col2: string, opts?: any) => Promise.resolve({ data: [], error: null }),
        then: (fn: any) => Promise.resolve({ data: [], error: null }).then(fn),
      }),
      order: (col2: string, opts?: any) => Promise.resolve({ data: [], error: null }),
      then: (fn: any) => Promise.resolve({ data: [], error: null }).then(fn),
    }),
    insert: (row: any) => Promise.resolve({ data: null, error: null }),
    update: (row: any) => ({ eq: (col: string, val: any) => Promise.resolve({ data: null, error: null }) }),
    delete: () => ({ eq: (col: string, val: any) => Promise.resolve({ data: null, error: null }) }),
  }),
};

export { supabase };
