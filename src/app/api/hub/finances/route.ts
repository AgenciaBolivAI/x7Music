import { createClient } from '@/lib/supabase/server';
import { ok, fail, handler } from '@/lib/api';
import { toCamel } from '@/lib/supabase/map';
import { requireRoles } from '@/lib/hub/server';

const INVOICE_COLS =
  'id, invoice_number, client_id, booking_id, line_items, subtotal, tax, total, status, paid_at, created_at, ' +
  'client:profiles!invoices_client_id_fkey(first_name,last_name,email,role)';

// GET /api/hub/finances?status=draft|sent|paid|void&client=<id>
// Admin: every invoice + business summary (pending balances, collected, 6-month series).
// Others: their own statement (invoices + pending balance).
export const GET = handler(async (req: Request) => {
  const auth = await requireRoles('any');
  if (auth.error) return auth.error;
  const sb = createClient();
  const sp = new URL(req.url).searchParams;
  const status = sp.get('status');
  const isAdmin = auth.user.role === 'admin';

  let q = sb.from('invoices').select(INVOICE_COLS).order('created_at', { ascending: false }).limit(1000);
  if (!isAdmin) q = q.eq('client_id', auth.user.id);
  else if (sp.get('client')) q = q.eq('client_id', sp.get('client')!);
  const { data, error } = await q;
  if (error) return fail(error.message, 500);
  const all = (data ?? []) as unknown as { status: string; total: number; paid_at: string | null; client_id: string }[];

  const pending = all.filter((i) => i.status === 'sent');
  const paid = all.filter((i) => i.status === 'paid');
  const now = new Date();
  const monthKey = (d: Date) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  const months: string[] = [];
  for (let i = 5; i >= 0; i--) months.push(monthKey(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1))));
  const collected = months.map((m) => paid.filter((i) => i.paid_at && monthKey(new Date(i.paid_at)) === m).reduce((s, i) => s + i.total, 0));

  const summary = {
    pendingCount: pending.length,
    pendingTotal: pending.reduce((s, i) => s + i.total, 0),
    pendingClients: new Set(pending.map((i) => i.client_id)).size,
    paidThisMonth: collected[collected.length - 1],
    paidAllTime: paid.reduce((s, i) => s + i.total, 0),
    draftCount: all.filter((i) => i.status === 'draft').length,
    byStatus: ['draft', 'sent', 'paid', 'void'].map((s) => ({ status: s, count: all.filter((i) => i.status === s).length })),
    series: { labels: months, collected },
  };

  const rows = status ? (data ?? []).filter((i) => (i as unknown as { status: string }).status === status) : data ?? [];
  return ok({ invoices: toCamel(rows), summary });
});

export const dynamic = 'force-dynamic';
