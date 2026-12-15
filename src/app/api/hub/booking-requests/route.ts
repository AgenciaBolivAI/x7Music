import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { ok, fail, zodFail, handler } from '@/lib/api';
import { toCamel } from '@/lib/supabase/map';
import { rateLimit, tooMany } from '@/lib/rateLimit';
import { requireRoles } from '@/lib/hub/server';
import { REQUEST_COLS } from '@/lib/hub/cols';

// GET /api/hub/booking-requests?status=review|quoted|accepted|declined|cancelled
// Admin sees all; a client sees only their own (RLS + filter).
export const GET = handler(async (req: Request) => {
  const auth = await requireRoles('any');
  if (auth.error) return auth.error;
  const sb = createClient();
  const status = new URL(req.url).searchParams.get('status');
  let q = sb.from('booking_requests').select(REQUEST_COLS).order('created_at', { ascending: false }).limit(300);
  if (auth.user.role !== 'admin') q = q.eq('client_id', auth.user.id);
  if (status) q = q.eq('status', status);
  const { data, error } = await q;
  if (error) return fail(error.message, 500);
  return ok({ requests: toCamel(data ?? []) });
});

const createSchema = z.object({
  artistId: z.string().uuid(),
  eventName: z.string().trim().min(2).max(200),
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  city: z.string().trim().max(120).optional().nullable(),
  venue: z.string().trim().max(200).optional().nullable(),
  details: z.string().trim().max(3000).optional().nullable(),
});

// POST /api/hub/booking-requests — any signed-in user requests an artist for an event
export const POST = handler(async (req: Request) => {
  const limited = rateLimit(req, 'booking_request', 10, 60 * 60 * 1000);
  if (!limited.ok) return tooMany(limited.retryAfter);
  const auth = await requireRoles('any');
  if (auth.error) return auth.error;
  const parsed = createSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return zodFail(parsed.error);
  const b = parsed.data;
  if (b.eventDate < new Date().toISOString().slice(0, 10)) return fail('The event date is in the past', 400);

  const sb = createClient();
  const { data: artist } = await sb.from('artists').select('id').eq('id', b.artistId).eq('is_published', true).maybeSingle();
  if (!artist) return fail('Artist not found', 404);

  const { data, error } = await sb
    .from('booking_requests')
    .insert({
      client_id: auth.user.id, // never from the body
      artist_id: b.artistId,
      event_name: b.eventName,
      event_date: b.eventDate,
      city: b.city || null,
      venue: b.venue || null,
      details: b.details || null,
    })
    .select(REQUEST_COLS)
    .single();
  if (error) return fail(error.message, 500);
  return ok({ request: toCamel(data) }, 201);
});

export const dynamic = 'force-dynamic';
