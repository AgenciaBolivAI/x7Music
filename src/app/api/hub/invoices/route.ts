import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { ok, fail, zodFail, handler } from '@/lib/api';
import { toCamel } from '@/lib/supabase/map';
import { requireRoles } from '@/lib/hub/server';

const schema = z.object({
  clientId: z.string().uuid(),
  status: z.enum(['draft', 'sent']).default('sent'),
  tax: z.number().int().min(0).max(100_000_000).default(0), // cents
  lineItems: z
    .array(
      z.object({
        description: z.string().trim().min(1).max(300),
        quantity: z.number().int().min(1).max(10_000),
        unitPrice: z.number().int().min(0).max(100_000_000), // cents
      })
    )
    .min(1)
    .max(50),
});

// POST /api/hub/invoices — admin issues a charge to a client/artist account
export const POST = handler(async (req: Request) => {
  const auth = await requireRoles([]);
  if (auth.error) return auth.error;
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return zodFail(parsed.error);
  const b = parsed.data;
  const sb = createClient();

  const year = new Date().getFullYear();
  const prefix = `X7-${year}-`;
  const { data: last } = await sb
    .from('invoices')
    .select('invoice_number')
    .like('invoice_number', `${prefix}%`)
    .order('invoice_number', { ascending: false })
    .limit(1);
  const lastSeq = last?.[0] ? parseInt(String(last[0].invoice_number).slice(prefix.length), 10) || 0 : 0;
  const invoiceNumber = `${prefix}${String(lastSeq + 1).padStart(4, '0')}`;

  const items = b.lineItems.map((li) => ({ ...li, total: li.quantity * li.unitPrice }));
  const subtotal = items.reduce((s, li) => s + li.total, 0);
  const { data, error } = await sb
    .from('invoices')
    .insert({
      invoice_number: invoiceNumber,
      client_id: b.clientId,
      line_items: items,
      subtotal,
      tax: b.tax,
      total: subtotal + b.tax,
      status: b.status,
    })
    .select('id, invoice_number, total, status')
    .single();
  if (error) return fail(error.message, 500);
  return ok({ invoice: toCamel(data) }, 201);
});

export const dynamic = 'force-dynamic';
