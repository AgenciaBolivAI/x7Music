
import { createClient } from '@/lib/supabase/server';
import { ok, fail, zodFail, handler } from '@/lib/api';
import { toCamel } from '@/lib/supabase/map';
import { requireRoles } from '@/lib/hub/server';
import { MEETING_COLS } from '@/lib/hub/cols';
import { meetingSchema } from '@/lib/hub/schemas';

// GET /api/hub/meetings?when=upcoming|past — admin all; others the meetings they attend (RLS)
export const GET = handler(async (req: Request) => {
  const auth = await requireRoles('any');
  if (auth.error) return auth.error;
  const sb = createClient();
  const when = new URL(req.url).searchParams.get('when');
  const now = new Date(Date.now() - 2 * 3600_000).toISOString(); // a meeting stays "upcoming" until 2h after start

  let q = sb.from('meetings').select(MEETING_COLS).limit(200);
  if (when === 'past') q = q.lt('starts_at', now).order('starts_at', { ascending: false });
  else if (when === 'upcoming') q = q.gte('starts_at', now).order('starts_at', { ascending: true });
  else q = q.order('starts_at', { ascending: false });

  const { data, error } = await q;
  if (error) return fail(error.message, 500);
  return ok({ meetings: toCamel(data ?? []) });
});


// POST /api/hub/meetings — admin
export const POST = handler(async (req: Request) => {
  const auth = await requireRoles([]);
  if (auth.error) return auth.error;
  const parsed = meetingSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return zodFail(parsed.error);
  const b = parsed.data;
  const sb = createClient();
  const { data: m, error } = await sb
    .from('meetings')
    .insert({
      title: b.title,
      starts_at: b.startsAt,
      duration_min: b.durationMin,
      join_url: b.joinUrl || null,
      location: b.location || null,
      notes: b.notes || null,
      project_id: b.projectId || null,
      created_by: auth.user.id,
    })
    .select('id')
    .single();
  if (error) return fail(error.message, 500);
  if (b.attendeeIds.length) {
    const { error: aErr } = await sb
      .from('meeting_attendees')
      .insert(b.attendeeIds.map((profile_id) => ({ meeting_id: m.id, profile_id })));
    if (aErr) return fail(aErr.message, 500);
  }
  const { data } = await sb.from('meetings').select(MEETING_COLS).eq('id', m.id).single();
  return ok({ meeting: toCamel(data) }, 201);
});

export const dynamic = 'force-dynamic';
