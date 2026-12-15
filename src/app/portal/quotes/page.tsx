'use client';

import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { hub, type BookingRequest } from '@/api/hubApi';
import { useHub, PageHeader, Spinner, Empty } from '@/components/hub/ui';
import { QuoteCard } from '@/components/hub/PortalHomes';

export default function QuotesPage() {
  const { h } = useHub();
  const [rows, setRows] = useState<BookingRequest[] | null>(null);
  const load = useCallback(() => {
    hub.requests().then((r) => setRows(r.data.requests.filter((x) => x.quoteAmount != null))).catch(() => setRows([]));
  }, []);
  useEffect(load, [load]);

  const act = async (r: BookingRequest, action: 'accept' | 'decline') => {
    try {
      await hub.updateRequest(r._id, { action });
      toast.success(action === 'accept' ? h('requests.acceptedMsg') : h('common.saved'));
      load();
    } catch { toast.error(h('common.error')); }
  };

  return (
    <div>
      <PageHeader title={h('requests.quotesTitle')} subtitle={h('requests.quotesSubtitle')} />
      {rows === null ? <Spinner /> : rows.length === 0 ? <section className="card"><Empty>{h('requests.noQuotes')}</Empty></section> : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {rows.map((r) => (
            <article key={r._id} className="card p-5">
              <QuoteCard r={r} />
              {r.quoteNotes && (
                <div className="mt-3 rounded-xl bg-hub-accent-soft px-4 py-3">
                  <p className="text-xs font-bold text-brand-gray-muted mb-1">{h('requests.terms')}</p>
                  <p className="text-sm text-white whitespace-pre-line">{r.quoteNotes}</p>
                </div>
              )}
              {r.status === 'quoted' && (
                <div className="flex gap-2 mt-4">
                  <button className="btn-primary flex-1" onClick={() => act(r, 'accept')}>{h('requests.accept')}</button>
                  <button className="btn-ghost" onClick={() => act(r, 'decline')}>{h('requests.decline')}</button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
