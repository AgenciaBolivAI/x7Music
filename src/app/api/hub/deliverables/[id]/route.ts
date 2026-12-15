import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { ok, fail, zodFail, handler } from '@/lib/api';
import { toCamel } from '@/lib/supabase/map';
import { requireRoles } from '@/lib/hub/server';

const schema = z.object({
  done: z.boolean().optional(),
  title: z.string().trim().min(1).max(200).optional(),
});

// PATCH /api/hub/deliverables/:id — staff tick it off; only admin renames
export const PATCH = handler(async (req: Request, { params }: { params: { id: string } }) => {
  const auth = await requireRoles(['team']);
  if (auth.error) return auth.error;
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return zodFail(parsed.error);
  const updates: Record<string, unknown> = {};
  if (parsed.data.done !== undefined) {
    updates.done = parsed.data.done;
    updates.done_at = parsed.data.done ? new Date().toISOString() : null;
  }
  if (parsed.data.title !== undefined && auth.user.role === 'admin') updates.title = parsed.data.title;
  if (!Object.keys(updates).length) return fail('Nothing to update', 400);
  const sb = createClient();
  const { data, error } = await sb
    .from('project_deliverables')
    .update(updates)
    .eq('id', params.id)
    .select('id, title, done, done_at, sort_order')
    .maybeSingle();
  if (error) return fail(error.message, 500);
  if (!data) return fail('Deliverable not found', 404);
  return ok({ deliverable: toCamel(data) });
});

// DELETE /api/hub/deliverables/:id — admin
export const DELETE = handler(async (_req: Request, { params }: { params: { id: string } }) => {
  const auth = await requireRoles([]);
  if (auth.error) return auth.error;
  const sb = createClient();
  const { error } = await sb.from('project_deliverables').delete().eq('id', params.id);
  if (error) return fail(error.message, 500);
  return ok();
});

export const dynamic = 'force-dynamic';
