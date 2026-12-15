import { createClient } from '@/lib/supabase/server';
import { ok, fail, handler } from '@/lib/api';
import { toCamel } from '@/lib/supabase/map';
import { requireRoles } from '@/lib/hub/server';

const ROLES = ['admin', 'team', 'artist', 'client'];

// GET /api/hub/people?role=team|artist|client|admin&q=
// Admin: everyone. Team: the staff directory only (admin + team).
export const GET = handler(async (req: Request) => {
  const auth = await requireRoles(['team']);
  if (auth.error) return auth.error;
  const sp = new URL(req.url).searchParams;
  const role = sp.get('role');
  const sb = createClient();

  const cols =
    auth.user.role === 'admin'
      ? 'id, first_name, last_name, email, role, department, company, phone, is_active, artist_id, created_at, artist:artists(name)'
      : 'id, first_name, last_name, email, role, department';
  let q = sb.from('profiles').select(cols).order('first_name').limit(1000);
  if (auth.user.role !== 'admin') q = q.in('role', ['admin', 'team']);
  if (role && ROLES.includes(role)) q = q.eq('role', role);
  const search = sp.get('q');
  if (search) {
    const safe = search.replace(/[%_,()\\]/g, '\\$&');
    q = q.or(`first_name.ilike.%${safe}%,last_name.ilike.%${safe}%,email.ilike.%${safe}%`);
  }
  const { data, error } = await q;
  if (error) return fail(error.message, 500);
  return ok({ people: toCamel(data ?? []) });
});

export const dynamic = 'force-dynamic';
