import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { ok, fail, zodFail, handler } from '@/lib/api';
import { toCamel } from '@/lib/supabase/map';
import { requireRoles, isoDay } from '@/lib/hub/server';
import { TASK_COLS } from '@/lib/hub/cols';


// GET /api/hub/tasks?status=open|done|overdue|today&assignee=<id>&project=<id>&q=
// Admin sees every task; everyone else only the tasks assigned to them (RLS + filter).
export const GET = handler(async (req: Request) => {
  const auth = await requireRoles('any');
  if (auth.error) return auth.error;
  const sb = createClient();
  const sp = new URL(req.url).searchParams;
  const status = sp.get('status');
  const today = isoDay(new Date());

  let q = sb.from('tasks').select(TASK_COLS).order('status', { ascending: false }).order('due_date', { ascending: true, nullsFirst: false }).limit(500);
  if (auth.user.role !== 'admin') q = q.eq('assignee_id', auth.user.id);
  else if (sp.get('assignee')) q = q.eq('assignee_id', sp.get('assignee')!);
  if (sp.get('project')) q = q.eq('project_id', sp.get('project')!);
  if (status === 'open' || status === 'done') q = q.eq('status', status);
  if (status === 'overdue') q = q.eq('status', 'open').lt('due_date', today);
  if (status === 'today') q = q.eq('status', 'open').eq('due_date', today);
  const search = sp.get('q');
  if (search) q = q.ilike('title', `%${search.replace(/[%_\\]/g, '\\$&')}%`);

  const { data, error } = await q;
  if (error) return fail(error.message, 500);
  return ok({ tasks: toCamel(data ?? []) });
});

const createSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).optional().nullable(),
  category: z.string().trim().max(40).optional().nullable(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  assigneeId: z.string().uuid().optional().nullable(),
  projectId: z.string().uuid().optional().nullable(),
});

// POST /api/hub/tasks — admin creates a task
export const POST = handler(async (req: Request) => {
  const auth = await requireRoles([]);
  if (auth.error) return auth.error;
  const parsed = createSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return zodFail(parsed.error);
  const b = parsed.data;
  const sb = createClient();
  const { data, error } = await sb
    .from('tasks')
    .insert({
      title: b.title,
      description: b.description || null,
      category: b.category || null,
      due_date: b.dueDate || null,
      assignee_id: b.assigneeId || null,
      project_id: b.projectId || null,
      created_by: auth.user.id,
    })
    .select(TASK_COLS)
    .single();
  if (error) return fail(error.message, 500);
  return ok({ task: toCamel(data) }, 201);
});

export const dynamic = 'force-dynamic';
