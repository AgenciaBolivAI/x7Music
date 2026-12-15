'use client';

import { useEffect, useState } from 'react';
import { Mail } from 'lucide-react';
import { hub, type Person } from '@/api/hubApi';
import { useHub, PageHeader, Spinner, Empty, Avatar } from '@/components/hub/ui';

export default function TeamPage() {
  const { h } = useHub();
  const [people, setPeople] = useState<Person[] | null>(null);
  useEffect(() => { hub.people().then((r) => setPeople(r.data.people)).catch(() => setPeople([])); }, []);
  return (
    <div>
      <PageHeader title={h('team.title')} subtitle={h('team.subtitle')} />
      {people === null ? <Spinner /> : people.length === 0 ? <section className="card"><Empty>{h('team.empty')}</Empty></section> : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {people.map((p) => (
            <article key={p._id} className="card p-5 flex items-center gap-4">
              <Avatar first={p.firstName} last={p.lastName} size={48} />
              <div className="min-w-0 flex-1">
                <p className="font-bold text-white truncate">{`${p.firstName} ${p.lastName}`.trim() || p.email}</p>
                <p className="text-sm text-brand-gray-muted truncate">{p.department || h(`roles.${p.role}`)}</p>
                <a href={`mailto:${p.email}`} className="text-xs text-brand-red hover:underline inline-flex items-center gap-1 mt-0.5"><Mail size={12} />{p.email}</a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
