import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase, type Tenant, type Subscription } from '../lib/supabase';

export interface ProfileInfo {
  id: string;
  email?: string | null;
  first_name?: string | null;
  last_name?: string | null;
}

interface AuthContextValue {
  user: User | null;
  profile: ProfileInfo | null;
  currentTenant: Tenant | null;
  tenants: Tenant[];
  subscription: Subscription | null;
  ecosystemAccess: Record<string, boolean>;
  isAdmin: boolean;
  loading: boolean;
  setCurrentTenant: (t: Tenant | null) => void;
  switchTenant: (tenantId: string) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  profile: null,
  currentTenant: null,
  tenants: [],
  subscription: null,
  ecosystemAccess: { nexus: true, app: true },
  isAdmin: false,
  loading: true,
  setCurrentTenant: () => {},
  switchTenant: () => {},
  signOut: async () => {},
});

function buildSub(t: Tenant): Subscription {
  return {
    id: t.id,
    tenant_id: t.id,
    plan: (t as Tenant & { plan?: string }).plan ?? 'enterprise',
    status: 'active',
    created_at: t.created_at,
  } as Subscription;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ProfileInfo | null>(null);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [currentTenant, setCurrentTenant] = useState<Tenant | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(async ({ data }) => {
      if (!active) return;
      const u = data.user ?? null;
      setUser(u);
      if (u) {
        setProfile({
          id: u.id,
          email: u.email ?? null,
          first_name: (u.user_metadata?.first_name as string | undefined) ?? null,
          last_name: (u.user_metadata?.last_name as string | undefined) ?? null,
        });
        const { data: rows } = await supabase
          .from('tenant_users')
          .select('role, tenants(*)')
          .eq('user_id', u.id)
          .eq('is_active', true);
        if (active && rows) {
          const mapped: Tenant[] = rows
            .map((r: { tenants?: Tenant | Tenant[] | null }) =>
              Array.isArray(r.tenants) ? r.tenants[0] : r.tenants
            )
            .filter(Boolean) as Tenant[];
          setTenants(mapped);
          if (mapped.length > 0) {
            setCurrentTenant(mapped[0]);
            setSubscription(buildSub(mapped[0]));
          }
          const hasAdmin = rows.some((r: { role?: string }) =>
            r.role === 'admin' || r.role === 'super_admin' || r.role === 'tenant_admin'
          );
          setIsAdmin(hasAdmin);
        }
      }
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  function switchTenant(tenantId: string) {
    const found = tenants.find((t) => t.id === tenantId) ?? null;
    if (found) {
      setCurrentTenant(found);
      setSubscription(buildSub(found));
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setTenants([]);
    setCurrentTenant(null);
    setSubscription(null);
    setIsAdmin(false);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        currentTenant,
        tenants,
        subscription,
        ecosystemAccess: { nexus: true, app: true },
        isAdmin,
        loading,
        setCurrentTenant,
        switchTenant,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
