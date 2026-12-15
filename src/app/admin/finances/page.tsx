'use client';

import Link from 'next/link';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { Plus, Trash2, DollarSign, CheckCircle2, FileText, Clock } from 'lucide-react';
import { hub, type Invoice, type FinanceSummary, type Person } from '@/api/hubApi';
import { TrendChart } from '@/components/admin/charts';
import { useHub, PageHeader, FilterPills, Spinner, Empty, Modal, Field, Kpi, StatusChip, Panel } from '@/components/hub/ui';

type Line = { description: string; quantity: number; price: string };

function Finances() {
  const { h, money, date, locale } = useHub();
  const router = useRouter();
  const sp = useSearchParams();
  const status = sp.get('status') || 'all';
  const [rows, setRows] = useState<Invoice[] | null>(null);
  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  const [open, setOpen] = useState(false);
  const [clientId, setClientId] = useState('');
  const [lines, setLines] = useState<Line[]>([{ description: '', quantity: 1, price: '' }]);
  const [tax, setTax] = useState('');

  const load = useCallback(() => {
    setRows(null);
    hub.finances({ status: status === 'all' ? undefined : status })
      .then((r) => { setRows(r.data.invoices); setSummary(r.data.summary); })
      .catch(() => setRows([]));
  }, [status]);
  useEffect(load, [load]);
  useEffect(() => { hub.people().then((r) => setPeople(r.data.people.filter((p) => p.role !== 'admin'))).catch(() => {}); }, []);

  const cents = (s: string) => Math.round((parseFloat(s.replace(/,/g, '')) || 0) * 100);
  const subtotal = lines.reduce((s, l) => s + cents(l.price) * (l.quantity || 0), 0);

  const create = async (asStatus: 'draft' | 'sent') => {
    const items = lines.filter((l) => l.description.trim() && cents(l.price) >= 0);
    if (!clientId || items.length === 0) { toast.error(h('common.required')); return; }
    try {
      await hub.createInvoice({
        clientId, status: asStatus, tax: cents(tax),
        lineItems: items.map((l) => ({ description: l.description.trim(), quantity: l.quantity || 1, unitPrice: cents(l.price) })),
      });
      toast.success(h('common.saved'));
      setOpen(false); setClientId(''); setLines([{ description: '', quantity: 1, price: '' }]); setTax('');
      load();
    } catch { toast.error(h('common.error')); }
  };
  const setStatusOf = async (inv: Invoice, s: string) => {
    try { await hub.updateInvoice(inv._id, s); load(); } catch { toast.error(h('common.error')); }
  };
  const remove = async (inv: Invoice) => {
    if (!window.confirm(h('common.confirmDelete'))) return;
    try { await hub.deleteInvoice(inv._id); load(); } catch { toast.error(h('common.error')); }
  };

  const monthLabels = (summary?.series.labels ?? []).map((m) =>
    new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' }).format(new Date(`${m}-01T00:00:00Z`))
  );

  return (
    <div>
      <PageHeader
        title={h('finances.title')}
        subtitle={h('finances.subtitle')}
        action={<button className="btn-primary gap-2" onClick={() => setOpen(true)}><Plus size={18} /> {h('finances.newInvoice')}</button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <Kpi label={h('finances.pending')} value={summary ? money(summary.pendingTotal) : '—'} sub={summary ? h('finances.invoicesPending', { n: summary.pendingCount }) : undefined} icon={<Clock size={22} />} href="?status=sent" />
        <Kpi label={h('finances.collectedMonth')} value={summary ? money(summary.paidThisMonth) : '—'} icon={<DollarSign size={22} />} href="?status=paid" />
        <Kpi label={h('finances.collectedAll')} value={summary ? money(summary.paidAllTime) : '—'} icon={<CheckCircle2 size={22} />} href="?status=paid" />
        <Kpi label={h('finances.drafts')} value={summary?.draftCount ?? '—'} icon={<FileText size={22} />} href="?status=draft" />
      </div>

      {summary && (
        <div className="grid grid-cols-1 xl:grid-cols-[2fr_1fr] gap-4 mb-6 items-start">
          <Panel title={h('finances.trend')}>
            <TrendChart values={summary.series.collected} labels={monthLabels} kind="area" format={(n) => money(n)} height={150} />
          </Panel>
          <Panel title={h('common.status')}>
            <ul className="space-y-1">
              {summary.byStatus.map((b) => (
                <li key={b.status}>
                  <Link href={`?status=${b.status}`} className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-white/[0.03]">
                    <StatusChip group="invoice" value={b.status} />
                    <span className="text-lg font-bold text-white">{b.count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      )}

      <FilterPills
        value={status}
        onChange={(v) => router.replace(`?status=${v}`)}
        options={[
          { value: 'all', label: h('common.all') },
          ...['sent', 'paid', 'draft', 'void'].map((s) => ({ value: s, label: h(`status.invoice.${s}`), count: summary?.byStatus.find((b) => b.status === s)?.count })),
        ]}
      />
      <section className="card overflow-x-auto">
        {rows === null ? <Spinner /> : rows.length === 0 ? <Empty>{h('finances.empty')}</Empty> : (
          <table className="w-full text-sm min-w-[720px]">
            <thead>
              <tr className="text-left text-brand-gray-muted border-b border-hub-line">
                <th className="px-5 py-3 font-semibold">{h('finances.number')}</th>
                <th className="px-5 py-3 font-semibold">{h('finances.fClient')}</th>
                <th className="px-5 py-3 font-semibold">{h('finances.date')}</th>
                <th className="px-5 py-3 font-semibold text-right">{h('finances.total')}</th>
                <th className="px-5 py-3 font-semibold">{h('common.status')}</th>
                <th className="px-5 py-3 font-semibold text-right">{h('common.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hub-line">
              {rows.map((inv) => (
                <tr key={inv._id}>
                  <td className="px-5 py-3 font-semibold text-white whitespace-nowrap">{inv.invoiceNumber}</td>
                  <td className="px-5 py-3 text-white">
                    {`${inv.client?.firstName ?? ''} ${inv.client?.lastName ?? ''}`.trim() || inv.client?.email}
                    <span className="block text-xs text-brand-gray-muted truncate max-w-[260px]">{inv.lineItems.map((l) => l.description).join(', ')}</span>
                  </td>
                  <td className="px-5 py-3 text-brand-gray-muted whitespace-nowrap">{date(inv.createdAt)}</td>
                  <td className="px-5 py-3 text-right font-bold text-white whitespace-nowrap">{money(inv.total)}</td>
                  <td className="px-5 py-3"><StatusChip group="invoice" value={inv.status} /></td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end gap-2 whitespace-nowrap">
                      {inv.status === 'draft' && <button className="text-brand-red font-semibold hover:underline" onClick={() => setStatusOf(inv, 'sent')}>{h('finances.markSent')}</button>}
                      {inv.status === 'sent' && <button className="text-brand-red font-semibold hover:underline" onClick={() => setStatusOf(inv, 'paid')}>{h('finances.markPaid')}</button>}
                      {(inv.status === 'draft' || inv.status === 'sent') && <button className="text-brand-gray-muted font-semibold hover:underline" onClick={() => setStatusOf(inv, 'void')}>{h('finances.void')}</button>}
                      {inv.status === 'draft' && <button className="text-brand-gray-muted hover:text-red-500" onClick={() => remove(inv)} aria-label={h('common.delete')}><Trash2 size={15} /></button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <Modal open={open} onClose={() => setOpen(false)} title={h('finances.newInvoice')} wide>
        <div className="space-y-4">
          <Field label={h('finances.fClient')}>
            <select className="input" value={clientId} onChange={(e) => setClientId(e.target.value)}>
              <option value="">{h('finances.choose')}</option>
              {people.map((p) => (
                <option key={p._id} value={p._id}>{`${p.firstName} ${p.lastName}`.trim() || p.email} · {h(`roles.${p.role}`)}</option>
              ))}
            </select>
          </Field>
          <div className="space-y-2">
            <div className="hidden sm:grid grid-cols-[1fr_80px_130px_32px] gap-2 text-xs font-semibold text-brand-gray-muted">
              <span>{h('finances.fLine')}</span><span>{h('finances.fQty')}</span><span>{h('finances.fPrice')}</span><span />
            </div>
            {lines.map((l, i) => (
              <div key={i} className="grid grid-cols-[1fr_70px] sm:grid-cols-[1fr_80px_130px_32px] gap-2">
                <input className="input col-span-2 sm:col-span-1" placeholder={h('finances.fLine')} value={l.description} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))} maxLength={300} />
                <input className="input" type="number" min={1} value={l.quantity} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, quantity: Number(e.target.value) } : x)))} aria-label={h('finances.fQty')} />
                <input className="input" inputMode="decimal" placeholder="0.00" value={l.price} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, price: e.target.value } : x)))} aria-label={h('finances.fPrice')} />
                <button className="text-brand-gray-muted hover:text-red-500 disabled:opacity-30" disabled={lines.length === 1} onClick={() => setLines(lines.filter((_, j) => j !== i))} aria-label={h('common.delete')}><Trash2 size={16} /></button>
              </div>
            ))}
            <button className="text-sm font-semibold text-brand-red hover:underline" onClick={() => setLines([...lines, { description: '', quantity: 1, price: '' }])}>+ {h('finances.addLine')}</button>
          </div>
          <div className="flex items-end justify-between gap-4 flex-wrap">
            <Field label={h('finances.fTax')}>
              <input className="input w-40" inputMode="decimal" placeholder="0.00" value={tax} onChange={(e) => setTax(e.target.value)} />
            </Field>
            <p className="text-lg font-bold text-white">{h('finances.total')}: {money(subtotal + cents(tax))}</p>
          </div>
          <div className="flex justify-end gap-2 pt-1 flex-wrap">
            <button className="btn-ghost" onClick={() => setOpen(false)}>{h('common.cancel')}</button>
            <button className="btn-outline" onClick={() => create('draft')}>{h('finances.saveDraft')}</button>
            <button className="btn-primary" onClick={() => create('sent')}>{h('finances.issue')}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default function FinancesPage() {
  return <Suspense><Finances /></Suspense>;
}
