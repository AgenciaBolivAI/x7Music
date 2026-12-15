'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { hub, type Person } from '@/api/hubApi';
import { getArtists } from '@/api/artistApi';
import { useHub, PageHeader, FilterPills, Spinner, Empty, Avatar } from '@/components/hub/ui';

const OWNER = 'stevenpantojas@x7musicgroup.com';

function People() {
  const { h, date } = useHub();
  const router = useRouter();
  const sp = useSearchParams();
  const role = sp.get('role') || 'all';
  const [people, setPeople] = useState<Person[] | null>(null);
  const [artists, setArtists] = useState<{ _id: string; name: string }[]>([]);
  const [q, setQ] = useState('');

  const load = useCallback(() => {
    hub.people({ role: role === 'all' ? undefined : role }).then((r) => setPeople(r.data.people)).catch(() => setPeople([]));
  }, [role]);
  useEffect(load, [load]);
  useEffect(() => { getArtists(true).then((r) => setArtists(r.data.artists ?? [])).catch(() => {}); }, []);

  const update = async (p: Person, body: Record<string, unknown>) => {
    try {
      const { data } = await hub.updatePerson(p._id, body);
      setPeople((l) => (l ?? []).map((x) => (x._id === p._id ? data.person : x)));
      toast.success(h('common.saved'));
    } catch { toast.error(h('common.error')); }
  };

  const list = (people ?? []).filter((p) =>
    !q || `${p.firstName} ${p.lastName} ${p.email}`.toLowerCase().includes(q.toLowerCase())
  );

  return (
    <div>
      <PageHeader title={h('people.title')} subtitle={h('people.subtitle')} />
      <div className="flex flex-wrap items-start gap-3 justify-between">
        <FilterPills
          value={role}
          onChange={(v) => router.replace(`?role=${v}`)}
          options={[{ value: 'all', label: h('common.all') }, ...['client', 'artist', 'team', 'admin'].map((r) => ({ value: r, label: h(`roles.${r}`) }))]}
        />
        <input className="input max-w-xs py-2" placeholder={h('common.search')} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <section className="card overflow-x-auto">
        {people === null ? <Spinner /> : list.length === 0 ? <Empty>{h('people.empty')}</Empty> : (
          <table className="w-full text-sm min-w-[860px]">
            <thead>
              <tr className="text-left text-brand-gray-muted border-b border-hub-line">
                <th className="px-5 py-3 font-semibold" />
                <th className="px-3 py-3 font-semibold">{h('people.role')}</th>
                <th className="px-3 py-3 font-semibold">{h('people.artistProfile')}</th>
                <th className="px-3 py-3 font-semibold">{h('people.department')}</th>
                <th className="px-3 py-3 font-semibold">{h('common.status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hub-line">
              {list.map((p) => {
                const owner = p.email?.toLowerCase() === OWNER;
                return (
                  <tr key={p._id}>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar first={p.firstName} last={p.lastName} size={34} />
                        <div className="min-w-0">
                          <p className="font-semibold text-white truncate">{`${p.firstName} ${p.lastName}`.trim() || p.email}</p>
                          <p className="text-xs text-brand-gray-muted truncate">{p.email}{p.createdAt && ` · ${h('people.joined')} ${date(p.createdAt)}`}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      {owner ? (
                        <span className="chip chip-blue">{h('people.owner')}</span>
                      ) : (
                        <select className="input py-1.5 w-36" value={p.role} onChange={(e) => update(p, { role: e.target.value })}>
                          {['client', 'artist', 'team'].map((r) => <option key={r} value={r}>{h(`roles.${r}`)}</option>)}
                        </select>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      {p.role === 'artist' ? (
                        <select className="input py-1.5 w-48" value={p.artistId ?? ''} onChange={(e) => update(p, { artistId: e.target.value || null })}>
                          <option value="">—</option>
                          {artists.map((a) => <option key={a._id} value={a._id}>{a.name}</option>)}
                        </select>
                      ) : <span className="text-brand-gray-muted">—</span>}
                    </td>
                    <td className="px-3 py-3">
                      {p.role === 'team' ? (
                        <input
                          className="input py-1.5 w-44"
                          defaultValue={p.department ?? ''}
                          placeholder={h('people.departmentPh')}
                          onBlur={(e) => e.target.value !== (p.department ?? '') && update(p, { department: e.target.value || null })}
                          maxLength={60}
                        />
                      ) : <span className="text-brand-gray-muted">—</span>}
                    </td>
                    <td className="px-3 py-3">
                      {owner ? <span className="chip chip-green">{h('people.active')}</span> : (
                        <button onClick={() => update(p, { isActive: !p.isActive })} className={`chip ${p.isActive !== false ? 'chip-green' : 'chip-gray'}`}>
                          {p.isActive !== false ? h('people.active') : h('people.inactive')}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

export default function PeoplePage() {
  return <Suspense><People /></Suspense>;
}
