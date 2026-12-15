import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { ok, fail, zodFail, handler } from '@/lib/api';
import { toCamel } from '@/lib/supabase/map';
import { requireRoles } from '@/lib/hub/server';

const schema = z.object({
  role: z.enum(['client', 'artist', 'team', 'admin']).optional(),
  artistId: z.string().uuid().nullable().optional(),
  department: z.string().trim().max(60).nullable().optional(),
  isActive: z.boolean().optional(),
});

const ADMIN_EMAIL = 'stevenpantojas@x7musicgroup.com';

// PATCH /api/hub/people/:id — admin sets a person's role, artist link, department, active flag.
// X7 has exactly one admin (Steven): nobody else can be made admin and his account can't be demoted.
export const PATCH = handler(async (req: Request, { params }: { params: { id: string } }) => {
  const auth = await requireRoles([]);
  if (auth.error) return auth.error;
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return zodFail(parsed.error);
  const b = parsed.data;
  const sb = createClient();
  const { data: person } = await sb.from('profiles').select('id, email, role').eq('id', params.id).maybeSingle();
  if (!person) return fail('Person not found', 404);
  const isOwner = (person.email ?? '').toLowerCase() === ADMIN_EMAIL;
  if (b.role === 'admin' && !isOwner) return fail('X7 has a single admin account', 400);
  if (isOwner && ((b.role && b.role !== 'admin') || b.isActive === false)) return fail('The owner account cannot be changed', 400);

  const updates: Record<string, unknown> = {};
  if (b.role) updates.role = b.role;
  if (b.artistId !== undefined) updates.artist_id = b.artistId;
  if (b.department !== undefined) updates.department = b.department || null;
  if (b.isActive !== undefined) updates.is_active = b.isActive;
  if (b.role && b.role !== 'artist' && b.artistId === undefined) updates.artist_id = null;
  if (!Object.keys(updates).length) return fail('Nothing to update', 400);

  const { data, error } = await sb
    .from('profiles')
    .update(updates)
    .eq('id', params.id)
    .select('id, first_name, last_name, email, role, department, company, phone, is_active, artist_id, created_at, artist:artists(name)')
    .single();
  if (error) return fail(error.message, 500);
  return ok({ person: toCamel(data) });
});

export const dynamic = 'force-dynamic';
