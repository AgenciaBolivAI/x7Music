'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { hub, type Activity } from '@/api/hubApi';
import { useHub, PageHeader, Spinner, Empty } from '@/components/hub/ui';

export default function ActivityPage() {
  const { h, date, time } = useHub();
  const [items, setItems] = useState<Activity[] | null>(null);
  useEffect(() => {
    hub.activity({ limit: '300' }).then((r) => setItems(r.data.activity)).catch(() => setItems([]));
  }, []);
  return (
    <div>
      <PageHeader title={h('activity.title')} subtitle={h('activity.subtitle')} />
      <section className="card px-5 py-2">
        {items === null ? <Spinner /> : items.length === 0 ? <Empty>{h('dash.noActivity')}</Empty> : (
          <ul className="divide-y divide-hub-line">
            {items.map((a) => (
              <li key={a._id}>
                <Link href={a.link || '#'} className="flex items-center gap-4 py-3 hover:text-brand-red">
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-semibold text-white">{a.message}</span>
                    {a.actor && <span className="block text-xs text-brand-gray-muted">{`${a.actor.firstName ?? ''} ${a.actor.lastName ?? ''}`.trim()}</span>}
                  </span>
                  <span className="text-xs text-brand-gray-muted whitespace-nowrap">{date(a.createdAt, { day: 'numeric', month: 'short' })} · {time(a.createdAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
