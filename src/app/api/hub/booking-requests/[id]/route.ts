import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { ok, fail, zodFail, handler } from '@/lib/api';
import { toCamel } from '@/lib/supabase/map';
import { requireRoles } from '@/lib/hub/server';
import { REQUEST_COLS } from '@/lib/hub/cols';

// GET /api/hub/booking-requests/:id — owner or admin
export const GET = handler(async (_req: Request, { params }: { params: { id: string } }) => {
  const auth = await requireRoles('any');
  if (auth.error) return auth.error;
  const sb = createClient();
  const { data, error } = await sb.from('booking_requests').select(REQUEST_COLS).eq('id', params.id).maybeSingle();
  if (error) return fail(error.message, 500);
  const row = data as unknown as { client_id: string } | null;
  if (!row || (auth.user.role !== 'admin' && row.client_id !== auth.user.id)) return fail('Request not found', 404);
  return ok({ request: toCamel(data) });
});

const adminSchema = z.object({
  action: z.enum(['quote', 'decline', 'reopen']),
  quoteAmount: z.number().int().min(0).max(100_000_000).optional(), // cents
  quoteNotes: z.string().trim().max(3000).optional().nullable(),
});
const clientSchema = z.object({ action: z.enum(['accept', 'decline', 'cancel']) });

// PATCH /api/hub/booking-requests/:id
//  admin:  quote (amount + notes → status quoted) | decline | reopen (→ review)
//  client: accept / decline a quote, or cancel a request still in review
export const PATCH = handler(async (req: Request, { params }: { params: { id: string } }) => {
  const auth = await requireRoles('any');
  if (auth.error) return auth.error;
  const body = await req.json().catch(() => ({}));
  const sb = createClient();
  const { data: current } = await sb.from('booking_requests').select('id, client_id, status').eq('id', params.id).maybeSingle();
  if (!current) return fail('Request not found', 404);

  if (auth.user.role === 'admin') {
    const parsed = adminSchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);
    const b = parsed.data;
    let updates: Record<string, unknown>;
    if (b.action === 'quote') {
      if (b.quoteAmount === undefined) return fail('Quote amount is required', 400);
      updates = { status: 'quoted', quote_amount: b.quoteAmount, quote_notes: b.quoteNotes || null, quoted_at: new Date().toISOString() };
    } else if (b.action === 'decline') {
      updates = { status: 'declined', responded_at: new Date().toISOString() };
    } else {
      updates = { status: 'review', responded_at: null };
    }
    const { data, error } = await sb.from('booking_requests').update(updates).eq('id', params.id).select(REQUEST_COLS).single();
    if (error) return fail(error.message, 500);
    return ok({ request: toCamel(data) });
  }

  // Client path: must own the request; RLS lets clients read but not update, so the
  // allowed transition is checked here and written with the service client.
  if (current.client_id !== auth.user.id) return fail('Request not found', 404);
  const parsed = clientSchema.safeParse(body);
  if (!parsed.success) return zodFail(parsed.error);
  const { action } = parsed.data;
  const allowed =
    (action === 'cancel' && current.status === 'review') ||
    ((action === 'accept' || action === 'decline') && current.status === 'quoted');
  if (!allowed) return fail('This request can no longer be changed', 409);
  const status = action === 'accept' ? 'accepted' : action === 'decline' ? 'declined' : 'cancelled';

  const svc = createServiceClient();
  const { data, error } = await svc
    .from('booking_requests')
    .update({ status, responded_at: new Date().toISOString() })
    .eq('id', params.id)
    .eq('client_id', auth.user.id)
    .select(REQUEST_COLS)
    .single();
  if (error) return fail(error.message, 500);
  return ok({ request: toCamel(data) });
});

export const dynamic = 'force-dynamic';
