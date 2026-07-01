// Supabase has been replaced by the Express + PostgreSQL backend.
// This stub keeps existing imports from crashing while non-core services
// degrade gracefully (they'll receive null data and fall through to their
// existing fallback paths).

const noopBuilder: any = new Proxy(
  {},
  {
    get(_target, prop) {
      if (prop === 'then') return undefined; // not a Promise itself
      return (..._args: any[]) => noopBuilder;
    },
  }
);

const resolved = (payload: any) =>
  Promise.resolve(payload);

const noopQueryBuilder: any = new Proxy(noopBuilder, {
  get(_target, prop) {
    if (prop === 'then') return undefined;
    if (
      prop === 'single' ||
      prop === 'maybeSingle'
    )
      return () => resolved({ data: null, error: null });
    return (..._args: any[]) => {
      const builder: any = new Proxy(
        { data: null, error: null, count: 0 },
        {
          get(t, p) {
            if (p === 'then')
              return (resolve: any) =>
                resolve({ data: null, error: null, count: 0 });
            if (p in t) return (t as any)[p];
            return (...__: any[]) => builder;
          },
        }
      );
      return builder;
    };
  },
});

export const supabase: any = {
  from: (_table: string) => noopQueryBuilder,
  auth: {
    signUp: async () => ({ data: { user: null, session: null }, error: null }),
    signInWithPassword: async () => ({ data: { user: null, session: null }, error: null }),
    signOut: async () => ({ error: null }),
    getUser: async () => ({ data: { user: null } }),
    getSession: async () => ({ data: { session: null } }),
    onAuthStateChange: (_cb: any) => ({
      data: { subscription: { unsubscribe: () => {} } },
    }),
    refreshSession: async () => ({ data: { session: null }, error: null }),
    resetPasswordForEmail: async () => ({ error: null }),
    updateUser: async () => ({ data: { user: null }, error: null }),
  },
  channel: (_name: string) => ({
    on: () => ({ subscribe: () => {} }),
  }),
  removeChannel: () => {},
};

export const supabaseRead: any = supabase;
export const isSupabaseConfigured = false;
export const SUPABASE_POOLER_URL = '';
