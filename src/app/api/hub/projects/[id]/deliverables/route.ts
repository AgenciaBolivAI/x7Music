import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { ok, fail, zodFail, handler } from '@/lib/api';
import { toCamel } from '@/lib/supabase/map';
import { requireRoles } from '@/lib/hub/server';

const schema = z.object({ title: z.string().trim().min(1).max(200) });

// POST /api/hub/projects/:id/deliverables — admin adds a deliverable
export const POST = handler(async (req: Request, { params }: { params: { id: string } }) => {
  const auth = await requireRoles([]);
  if (auth.error) return auth.error;
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return zodFail(parsed.error);
  const sb = createClient();
  const { count } = await sb.from('project_deliverables').select('id', { count: 'exact', head: true }).eq('project_id', params.id);
  const { data, error } = await sb
    .from('project_deliverables')
    .insert({ project_id: params.id, title: parsed.data.title, sort_order: count ?? 0 })
    .select('id, title, done, done_at, sort_order')
    .single();
  if (error) return fail(error.message, 500);
  return ok({ deliverable: toCamel(data) }, 201);
});

export const dynamic = 'force-dynamic';
