'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { createClient } from '@/lib/supabase/client';

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: 'client' | 'admin' | 'artist' | 'team';
  artistId?: string;
  department?: string;
  company?: string;
  phone?: string;
  avatarUrl?: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  isAdmin: boolean;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [supabase] = useState(() => createClient());
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadProfile = async () => {
    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (!authUser) { setUser(null); return; }
    // Read the full profile; if that fails (e.g. a column not migrated yet) fall back to the
    // core fields so an admin is never demoted to "client" by a schema mismatch.
    type ProfileRow = {
      first_name?: string; last_name?: string; role?: string; company?: string | null; phone?: string | null;
      avatar_url?: string | null; artist_id?: string | null; department?: string | null;
    };
    let p: ProfileRow | null = null;
    const full = await supabase
      .from('profiles')
      .select('first_name, last_name, role, company, phone, avatar_url, artist_id, department')
      .eq('id', authUser.id)
      .maybeSingle();
    if (full.error) {
      const core = await supabase
        .from('profiles')
        .select('first_name, last_name, role, company, phone, avatar_url')
        .eq('id', authUser.id)
        .maybeSingle();
      p = (core.data as ProfileRow | null) ?? null;
    } else {
      p = (full.data as ProfileRow | null) ?? null;
    }
    setUser({
      id: authUser.id,
      email: authUser.email ?? '',
      firstName: p?.first_name ?? '',
      lastName: p?.last_name ?? '',
      role: (p?.role as User['role']) ?? 'client',
      artistId: p?.artist_id ?? undefined,
      department: p?.department ?? undefined,
      company: p?.company ?? undefined,
      phone: p?.phone ?? undefined,
      avatarUrl: p?.avatar_url ?? undefined,
    });
  };

  useEffect(() => {
    loadProfile().finally(() => setIsLoading(false));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) setUser(null);
      else loadProfile();
    });
    return () => sub.subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const logout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    window.location.href = '/';
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        logout,
        refresh: loadProfile,
        isAdmin: user?.role === 'admin',
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
