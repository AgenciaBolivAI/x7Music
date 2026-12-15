import { createClient } from '@/lib/supabase/server';
import { ok, fail, zodFail, handler } from '@/lib/api';
import { toCamel } from '@/lib/supabase/map';
import { requireRoles } from '@/lib/hub/server';
import { MEETING_COLS } from '@/lib/hub/cols';
import { meetingSchema } from '@/lib/hub/schemas';

// PUT /api/hub/meetings/:id — admin replaces details + attendee list
export const PUT = handler(async (req: Request, { params }: { params: { id: string } }) => {
  const auth = await requireRoles([]);
  if (auth.error) return auth.error;
  const parsed = meetingSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return zodFail(parsed.error);
  const b = parsed.data;
  const sb = createClient();
  const { error } = await sb
    .from('meetings')
    .update({
      title: b.title,
      starts_at: b.startsAt,
      duration_min: b.durationMin,
      join_url: b.joinUrl || null,
      location: b.location || null,
      notes: b.notes || null,
      project_id: b.projectId || null,
    })
    .eq('id', params.id);
  if (error) return fail(error.message, 500);
  await sb.from('meeting_attendees').delete().eq('meeting_id', params.id);
  if (b.attendeeIds.length) {
    const { error: aErr } = await sb
      .from('meeting_attendees')
      .insert(b.attendeeIds.map((profile_id) => ({ meeting_id: params.id, profile_id })));
    if (aErr) return fail(aErr.message, 500);
  }
  const { data } = await sb.from('meetings').select(MEETING_COLS).eq('id', params.id).single();
  return ok({ meeting: toCamel(data) });
});

// DELETE /api/hub/meetings/:id — admin
export const DELETE = handler(async (_req: Request, { params }: { params: { id: string } }) => {
  const auth = await requireRoles([]);
  if (auth.error) return auth.error;
  const sb = createClient();
  const { error } = await sb.from('meetings').delete().eq('id', params.id);
  if (error) return fail(error.message, 500);
  return ok();
});

export const dynamic = 'force-dynamic';
