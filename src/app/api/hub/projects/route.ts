import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { ok, fail, zodFail, handler } from '@/lib/api';
import { toCamel } from '@/lib/supabase/map';
import { requireRoles } from '@/lib/hub/server';
import { PROJECT_COLS } from '@/lib/hub/cols';

const ACTIVE = ['planning', 'production', 'release'];

// GET /api/hub/projects?status=active|planning|production|release|released|archived&artist=<id>
// Staff see all projects; an artist sees only their own (RLS + explicit filter).
export const GET = handler(async (req: Request) => {
  const auth = await requireRoles(['team', 'artist']);
  if (auth.error) return auth.error;
  const sb = createClient();
  const sp = new URL(req.url).searchParams;
  const status = sp.get('status');

  let q = sb.from('projects').select(PROJECT_COLS).order('release_date', { ascending: true, nullsFirst: false }).limit(300);
  if (auth.user.role === 'artist') {
    if (!auth.user.artistId) return ok({ projects: [] });
    q = q.eq('artist_id', auth.user.artistId);
  } else if (sp.get('artist')) {
    q = q.eq('artist_id', sp.get('artist')!);
  }
  if (status === 'active') q = q.in('status', ACTIVE);
  else if (status) q = q.eq('status', status);

  const { data, error } = await q;
  if (error) return fail(error.message, 500);
  return ok({ projects: toCamel(data ?? []) });
});

const createSchema = z.object({
  title: z.string().trim().min(1).max(200),
  kind: z.enum(['single', 'ep', 'album']).default('single'),
  artistId: z.string().uuid().nullable().optional(),
  status: z.enum(['planning', 'production', 'release', 'released', 'archived']).default('planning'),
  releaseDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  coverUrl: z.string().url().max(1000).nullable().optional().or(z.literal('')),
  notes: z.string().max(4000).nullable().optional(),
  deliverables: z.array(z.string().trim().min(1).max(200)).max(50).optional(),
});

// POST /api/hub/projects — admin; optional starter deliverables
export const POST = handler(async (req: Request) => {
  const auth = await requireRoles([]);
  if (auth.error) return auth.error;
  const parsed = createSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return zodFail(parsed.error);
  const b = parsed.data;
  const sb = createClient();
  const { data: project, error } = await sb
    .from('projects')
    .insert({
      title: b.title,
      kind: b.kind,
      artist_id: b.artistId || null,
      status: b.status,
      release_date: b.releaseDate || null,
      cover_url: b.coverUrl || null,
      notes: b.notes || null,
      created_by: auth.user.id,
    })
    .select('id')
    .single();
  if (error) return fail(error.message, 500);

  if (b.deliverables?.length) {
    const rows = b.deliverables.map((title, i) => ({ project_id: project.id, title, sort_order: i }));
    const { error: dErr } = await sb.from('project_deliverables').insert(rows);
    if (dErr) return fail(dErr.message, 500);
  }
  const { data } = await sb.from('projects').select(PROJECT_COLS).eq('id', project.id).single();
  return ok({ project: toCamel(data) }, 201);
});

export const dynamic = 'force-dynamic';
