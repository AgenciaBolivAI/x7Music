import { createClient } from '@/lib/supabase/server';
import { ok, fail, handler } from '@/lib/api';
import { toCamel } from '@/lib/supabase/map';
import { requireRoles } from '@/lib/hub/server';

// GET /api/hub/activity?kind=&limit= — admin activity feed
export const GET = handler(async (req: Request) => {
  const auth = await requireRoles([]);
  if (auth.error) return auth.error;
  const sp = new URL(req.url).searchParams;
  const limit = Math.min(Math.max(parseInt(sp.get('limit') || '50', 10) || 50, 1), 500);
  const sb = createClient();
  let q = sb
    .from('activity_log')
    .select('id, kind, message, link, created_at, actor:profiles!activity_log_actor_id_fkey(first_name,last_name)')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (sp.get('kind')) q = q.eq('kind', sp.get('kind')!);
  const { data, error } = await q;
  if (error) return fail(error.message, 500);
  return ok({ activity: toCamel(data ?? []) });
});

export const dynamic = 'force-dynamic';
