import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { ok, fail, zodFail, handler } from '@/lib/api';
import { toCamel } from '@/lib/supabase/map';
import { requireRoles } from '@/lib/hub/server';

const schema = z.object({ status: z.enum(['draft', 'sent', 'paid', 'void']) });

// PATCH /api/hub/invoices/:id — admin moves an invoice: draft → sent → paid, or void
export const PATCH = handler(async (req: Request, { params }: { params: { id: string } }) => {
  const auth = await requireRoles([]);
  if (auth.error) return auth.error;
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return zodFail(parsed.error);
  const { status } = parsed.data;
  const sb = createClient();
  const { data, error } = await sb
    .from('invoices')
    .update({ status, paid_at: status === 'paid' ? new Date().toISOString() : null })
    .eq('id', params.id)
    .select('id, invoice_number, total, status, paid_at')
    .maybeSingle();
  if (error) return fail(error.message, 500);
  if (!data) return fail('Invoice not found', 404);
  return ok({ invoice: toCamel(data) });
});

// DELETE /api/hub/invoices/:id — admin, drafts only (issued invoices are voided, never deleted)
export const DELETE = handler(async (_req: Request, { params }: { params: { id: string } }) => {
  const auth = await requireRoles([]);
  if (auth.error) return auth.error;
  const sb = createClient();
  const { data: inv } = await sb.from('invoices').select('status').eq('id', params.id).maybeSingle();
  if (!inv) return fail('Invoice not found', 404);
  if (inv.status !== 'draft') return fail('Only drafts can be deleted; void it instead', 409);
  const { error } = await sb.from('invoices').delete().eq('id', params.id);
  if (error) return fail(error.message, 500);
  return ok();
});

export const dynamic = 'force-dynamic';
