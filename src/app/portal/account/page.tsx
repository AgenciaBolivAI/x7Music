'use client';

import { useEffect, useState } from 'react';
import { Clock, CheckCircle2 } from 'lucide-react';
import { hub, type Invoice, type FinanceSummary } from '@/api/hubApi';
import { useHub, PageHeader, Spinner, Empty, StatusChip } from '@/components/hub/ui';

export default function AccountPage() {
  const { h, money, date } = useHub();
  const [rows, setRows] = useState<Invoice[] | null>(null);
  const [sum, setSum] = useState<FinanceSummary | null>(null);
  useEffect(() => {
    hub.finances().then((r) => { setRows(r.data.invoices.filter((i) => i.status !== 'draft')); setSum(r.data.summary); }).catch(() => setRows([]));
  }, []);
  return (
    <div>
      <PageHeader title={h('account.title')} subtitle={h('account.subtitle')} />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <div className="card p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-hub-accent-soft text-brand-red flex items-center justify-center"><Clock size={22} /></div>
          <div><p className="text-sm text-brand-gray-muted">{h('account.balance')}</p><p className="text-3xl font-extrabold text-white">{sum ? money(sum.pendingTotal) : '—'}</p></div>
        </div>
        <div className="card p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-hub-accent-soft text-brand-red flex items-center justify-center"><CheckCircle2 size={22} /></div>
          <div><p className="text-sm text-brand-gray-muted">{h('account.paidTotal')}</p><p className="text-3xl font-extrabold text-white">{sum ? money(sum.paidAllTime) : '—'}</p></div>
        </div>
      </div>
      <section className="card px-5 py-1">
        <h2 className="font-bold text-white pt-4 pb-2">{h('account.movements')}</h2>
        {rows === null ? <Spinner /> : rows.length === 0 ? <Empty>{h('account.empty')}</Empty> : (
          <ul className="divide-y divide-hub-line">
            {rows.map((i) => (
              <li key={i._id} className="py-3 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-white truncate">{i.lineItems.map((l) => l.description).join(', ') || i.invoiceNumber}</p>
                  <p className="text-xs text-brand-gray-muted">{i.invoiceNumber} · {date(i.createdAt)}</p>
                </div>
                <span className="font-bold text-white">{money(i.total)}</span>
                <StatusChip group="invoice" value={i.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
