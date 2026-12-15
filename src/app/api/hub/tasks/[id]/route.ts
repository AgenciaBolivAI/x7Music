import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { ok, fail, zodFail, handler } from '@/lib/api';
import { toCamel } from '@/lib/supabase/map';
import { requireRoles } from '@/lib/hub/server';
import { TASK_COLS } from '@/lib/hub/cols';

const patchSchema = z.object({
  status: z.enum(['open', 'done']).optional(),
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  category: z.string().trim().max(40).nullable().optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  assigneeId: z.string().uuid().nullable().optional(),
  projectId: z.string().uuid().nullable().optional(),
});

// PATCH /api/hub/tasks/:id — the assignee may only tick it done/open; admin may edit everything.
export const PATCH = handler(async (req: Request, { params }: { params: { id: string } }) => {
  const auth = await requireRoles('any');
  if (auth.error) return auth.error;
  const parsed = patchSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return zodFail(parsed.error);
  const b = parsed.data;
  const sb = createClient();

  const { data: task } = await sb.from('tasks').select('id, assignee_id').eq('id', params.id).maybeSingle();
  if (!task) return fail('Task not found', 404);
  const isAdmin = auth.user.role === 'admin';
  if (!isAdmin && task.assignee_id !== auth.user.id) return fail('Access denied', 403);

  const updates: Record<string, unknown> = {};
  if (b.status) {
    updates.status = b.status;
    updates.completed_at = b.status === 'done' ? new Date().toISOString() : null;
  }
  if (isAdmin) {
    if (b.title !== undefined) updates.title = b.title;
    if (b.description !== undefined) updates.description = b.description;
    if (b.category !== undefined) updates.category = b.category;
    if (b.dueDate !== undefined) updates.due_date = b.dueDate;
    if (b.assigneeId !== undefined) updates.assignee_id = b.assigneeId;
    if (b.projectId !== undefined) updates.project_id = b.projectId;
  }
  if (Object.keys(updates).length === 0) return fail('Nothing to update', 400);

  const { data, error } = await sb.from('tasks').update(updates).eq('id', params.id).select(TASK_COLS).single();
  if (error) return fail(error.message, 500);
  return ok({ task: toCamel(data) });
});

// DELETE /api/hub/tasks/:id — admin
export const DELETE = handler(async (_req: Request, { params }: { params: { id: string } }) => {
  const auth = await requireRoles([]);
  if (auth.error) return auth.error;
  const sb = createClient();
  const { error } = await sb.from('tasks').delete().eq('id', params.id);
  if (error) return fail(error.message, 500);
  return ok();
});

export const dynamic = 'force-dynamic';
