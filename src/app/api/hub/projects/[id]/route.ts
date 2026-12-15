import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { ok, fail, zodFail, handler } from '@/lib/api';
import { toCamel } from '@/lib/supabase/map';
import { requireRoles } from '@/lib/hub/server';
import { PROJECT_COLS } from '@/lib/hub/cols';

// GET /api/hub/projects/:id — staff, or the project's artist (RLS scopes it)
export const GET = handler(async (_req: Request, { params }: { params: { id: string } }) => {
  const auth = await requireRoles(['team', 'artist']);
  if (auth.error) return auth.error;
  const sb = createClient();
  const { data, error } = await sb.from('projects').select(PROJECT_COLS).eq('id', params.id).maybeSingle();
  if (error) return fail(error.message, 500);
  if (!data) return fail('Project not found', 404);
  if (auth.user.role === 'artist' && (data as unknown as { artist_id: string | null }).artist_id !== auth.user.artistId) return fail('Project not found', 404);
  return ok({ project: toCamel(data) });
});

const patchSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  kind: z.enum(['single', 'ep', 'album']).optional(),
  artistId: z.string().uuid().nullable().optional(),
  status: z.enum(['planning', 'production', 'release', 'released', 'archived']).optional(),
  releaseDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  coverUrl: z.string().url().max(1000).nullable().optional().or(z.literal('')),
  notes: z.string().max(4000).nullable().optional(),
});

// PATCH /api/hub/projects/:id — admin
export const PATCH = handler(async (req: Request, { params }: { params: { id: string } }) => {
  const auth = await requireRoles([]);
  if (auth.error) return auth.error;
  const parsed = patchSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return zodFail(parsed.error);
  const b = parsed.data;
  const map: Record<string, string> = {
    title: 'title', kind: 'kind', artistId: 'artist_id', status: 'status',
    releaseDate: 'release_date', coverUrl: 'cover_url', notes: 'notes',
  };
  const updates: Record<string, unknown> = {};
  for (const [k, col] of Object.entries(map)) {
    const val = (b as Record<string, unknown>)[k];
    if (val !== undefined) updates[col] = val === '' ? null : val;
  }
  if (!Object.keys(updates).length) return fail('Nothing to update', 400);
  const sb = createClient();
  const { data, error } = await sb.from('projects').update(updates).eq('id', params.id).select(PROJECT_COLS).single();
  if (error) return fail(error.message, 500);
  return ok({ project: toCamel(data) });
});

// DELETE /api/hub/projects/:id — admin
export const DELETE = handler(async (_req: Request, { params }: { params: { id: string } }) => {
  const auth = await requireRoles([]);
  if (auth.error) return auth.error;
  const sb = createClient();
  const { error } = await sb.from('projects').delete().eq('id', params.id);
  if (error) return fail(error.message, 500);
  return ok();
});

export const dynamic = 'force-dynamic';
