'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, MapPin } from 'lucide-react';
import { hub, type BookingRequest } from '@/api/hubApi';
import { useHub, PageHeader, Spinner, Empty, StatusChip } from '@/components/hub/ui';

export default function MyRequestsPage() {
  const { h, date, money } = useHub();
  const [rows, setRows] = useState<BookingRequest[] | null>(null);
  const load = useCallback(() => { hub.requests().then((r) => setRows(r.data.requests)).catch(() => setRows([])); }, []);
  useEffect(load, [load]);

  const cancel = async (r: BookingRequest) => {
    if (!window.confirm(h('requests.cancel') + '?')) return;
    try { await hub.updateRequest(r._id, { action: 'cancel' }); load(); } catch { toast.error(h('common.error')); }
  };

  return (
    <div>
      <PageHeader
        title={h('requests.mine')}
        subtitle={h('requests.mineSubtitle')}
        action={<Link href="/portal/booking" className="btn-primary gap-2"><Plus size={18} /> {h('requests.newRequest')}</Link>}
      />
      <section className="card px-5 py-1">
        {rows === null ? <Spinner /> : rows.length === 0 ? <Empty>{h('client.noRequests')}</Empty> : (
          <ul className="divide-y divide-hub-line">
            {rows.map((r) => (
              <li key={r._id} className="py-4 flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-brand-gray-muted">#BK-{r.number}</p>
                  <p className="font-bold text-white">{r.eventName}</p>
                  <p className="text-sm text-brand-gray-muted">
                    {r.artist?.name ?? '—'} · {date(r.eventDate)}
                    {(r.city || r.venue) && <span className="inline-flex items-center gap-1 ml-1"><MapPin size={12} />{[r.venue, r.city].filter(Boolean).join(', ')}</span>}
                  </p>
                </div>
                {r.quoteAmount != null && <span className="font-bold text-white">{money(r.quoteAmount)}</span>}
                <StatusChip group="request" value={r.status} />
                {r.status === 'quoted' && <Link href="/portal/quotes" className="btn-primary py-2 text-sm">{h('common.viewDetail')}</Link>}
                {r.status === 'review' && <button className="btn-ghost text-sm" onClick={() => cancel(r)}>{h('requests.cancel')}</button>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
