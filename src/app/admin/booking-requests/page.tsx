'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { MapPin, CalendarDays, Mic2, Mail } from 'lucide-react';
import { hub, type BookingRequest } from '@/api/hubApi';
import { useHub, PageHeader, FilterPills, Spinner, Empty, Modal, Field, StatusChip } from '@/components/hub/ui';

function Requests() {
  const { h, date, money } = useHub();
  const router = useRouter();
  const sp = useSearchParams();
  const status = sp.get('status') || 'all';
  const [rows, setRows] = useState<BookingRequest[] | null>(null);
  const [quoting, setQuoting] = useState<BookingRequest | null>(null);
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');

  const load = useCallback(() => {
    setRows(null);
    hub.requests({ status: status === 'all' ? undefined : status }).then((r) => setRows(r.data.requests)).catch(() => setRows([]));
  }, [status]);
  useEffect(load, [load]);

  const act = async (r: BookingRequest, action: string, extra: Record<string, unknown> = {}) => {
    try {
      await hub.updateRequest(r._id, { action, ...extra });
      toast.success(h('common.saved'));
      load();
    } catch { toast.error(h('common.error')); }
  };
  const sendQuote = async () => {
    if (!quoting) return;
    const cents = Math.round((parseFloat(amount.replace(/,/g, '')) || 0) * 100);
    if (cents <= 0) { toast.error(h('common.required')); return; }
    await act(quoting, 'quote', { quoteAmount: cents, quoteNotes: notes || null });
    setQuoting(null);
  };

  return (
    <div>
      <PageHeader title={h('requests.title')} subtitle={h('requests.subtitle')} />
      <FilterPills
        value={status}
        onChange={(v) => router.replace(`?status=${v}`)}
        options={[{ value: 'all', label: h('common.all') }, ...['review', 'quoted', 'accepted', 'declined', 'cancelled'].map((s) => ({ value: s, label: h(`status.request.${s}`) }))]}
      />
      {rows === null ? <Spinner /> : rows.length === 0 ? <section className="card"><Empty>{h('requests.empty')}</Empty></section> : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {rows.map((r) => (
            <article key={r._id} className="card p-5">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-brand-gray-muted">#BK-{r.number}</p>
                  <h3 className="font-bold text-white text-lg leading-snug">{r.eventName}</h3>
                </div>
                <StatusChip group="request" value={r.status} />
              </div>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
                <div className="flex items-center gap-2 text-white"><Mic2 size={15} className="text-brand-red" />{r.artist?.name ?? '—'}</div>
                <div className="flex items-center gap-2 text-white"><CalendarDays size={15} className="text-brand-red" />{date(r.eventDate)}</div>
                {(r.city || r.venue) && <div className="flex items-center gap-2 text-white sm:col-span-2"><MapPin size={15} className="text-brand-red" />{[r.venue, r.city].filter(Boolean).join(', ')}</div>}
                <div className="flex items-center gap-2 text-white sm:col-span-2 min-w-0">
                  <Mail size={15} className="text-brand-red shrink-0" />
                  <span className="truncate">
                    {`${r.client?.firstName ?? ''} ${r.client?.lastName ?? ''}`.trim()}{r.client?.company && ` · ${r.client.company}`} · <a className="text-brand-red hover:underline" href={`mailto:${r.client?.email}`}>{r.client?.email}</a>
                  </span>
                </div>
              </dl>
              {r.details && <p className="text-sm text-brand-gray-muted mt-3 whitespace-pre-line">{r.details}</p>}
              {r.quoteAmount != null && (
                <div className="mt-3 rounded-xl bg-hub-accent-soft px-4 py-3">
                  <p className="text-sm font-bold text-white">{h('requests.amount')}: {money(r.quoteAmount)}</p>
                  {r.quoteNotes && <p className="text-sm text-brand-gray-muted whitespace-pre-line">{r.quoteNotes}</p>}
                </div>
              )}
              <div className="flex flex-wrap gap-2 mt-4">
                {(r.status === 'review' || r.status === 'quoted') && (
                  <button className="btn-primary py-2" onClick={() => { setQuoting(r); setAmount(r.quoteAmount ? String(r.quoteAmount / 100) : ''); setNotes(r.quoteNotes ?? ''); }}>
                    {h('requests.quote')}
                  </button>
                )}
                {(r.status === 'review' || r.status === 'quoted') && <button className="btn-ghost" onClick={() => act(r, 'decline')}>{h('requests.decline')}</button>}
                {(r.status === 'declined' || r.status === 'cancelled') && <button className="btn-ghost" onClick={() => act(r, 'reopen')}>{h('requests.reopen')}</button>}
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal open={!!quoting} onClose={() => setQuoting(null)} title={`${h('requests.quote')} · #BK-${quoting?.number ?? ''}`}>
        <div className="space-y-4">
          <Field label={h('requests.fAmount')}>
            <input className="input" inputMode="decimal" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus />
          </Field>
          <Field label={h('requests.fNotes')}>
            <textarea className="input min-h-[100px]" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={3000} />
          </Field>
          <div className="flex justify-end gap-2">
            <button className="btn-ghost" onClick={() => setQuoting(null)}>{h('common.cancel')}</button>
            <button className="btn-primary" onClick={sendQuote}>{h('requests.sendQuote')}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default function BookingRequestsPage() {
  return <Suspense><Requests /></Suspense>;
}
