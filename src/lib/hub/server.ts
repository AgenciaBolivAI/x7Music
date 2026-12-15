import { createClient } from '@/lib/supabase/server';
import { fail } from '@/lib/api';

export type HubRole = 'admin' | 'team' | 'artist' | 'client';

export interface HubUser {
  id: string;
  role: HubRole;
  firstName: string;
  email: string;
  artistId: string | null;
}

/** Current hub user from the Supabase session (role + artist link read from the DB, never from input). */
export async function getHubUser(): Promise<HubUser | null> {
  const sb = createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;
  const { data: p } = await sb
    .from('profiles')
    .select('role, is_active, first_name, email, artist_id')
    .eq('id', user.id)
    .maybeSingle();
  if (!p || p.is_active === false) return null;
  return {
    id: user.id,
    role: ((p.role as string) ?? 'client') as HubRole,
    firstName: (p.first_name as string) ?? '',
    email: ((p.email as string) || user.email || '').toLowerCase(),
    artistId: (p.artist_id as string) ?? null,
  };
}

type Guard = { error: ReturnType<typeof fail>; user?: never } | { user: HubUser; error?: never };

/** Require a signed-in user whose role is one of `roles` (admin always passes). */
export async function requireRoles(roles: HubRole[] | 'any'): Promise<Guard> {
  const user = await getHubUser();
  if (!user) return { error: fail('Not authorized', 401) };
  if (roles !== 'any' && user.role !== 'admin' && !roles.includes(user.role)) {
    return { error: fail('Access denied', 403) };
  }
  return { user };
}

export const isStaff = (u: HubUser) => u.role === 'admin' || u.role === 'team';

/** Start/end (YYYY-MM-DD) of a ±N-day window around today, UTC. */
export function isoDay(d: Date) {
  return d.toISOString().slice(0, 10);
}
