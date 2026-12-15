'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ExternalLink, Layers, ArrowRight } from 'lucide-react';
import { getAllCatalog, type CatalogEntry } from '@/api/catalogApi';
import { useHub, PageHeader, Panel } from '@/components/hub/ui';
import { PRO_LINKS } from '@/components/hub/proLinks';

const STATUSES = ['pending', 'in_progress', 'registered', 'issue'] as const;
const TONE: Record<string, string> = { pending: 'text-amber-600', in_progress: 'text-violet-600', registered: 'text-emerald-600', issue: 'text-red-600' };

export default function PublishingPage() {
  const { h } = useHub();
  const [entries, setEntries] = useState<CatalogEntry[] | null>(null);
  useEffect(() => { getAllCatalog().then((r) => setEntries(r.data.entries)).catch(() => setEntries([])); }, []);

  return (
    <div className="space-y-6">
      <PageHeader title={h('publishing.title')} subtitle={h('publishing.subtitle')} />

      <Panel title={h('publishing.registration')} action={<Link href="/admin/catalog" className="text-brand-red text-sm font-semibold hover:underline">{h('publishing.openCatalog')}</Link>}>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {STATUSES.map((s) => (
            <Link key={s} href={`/admin/catalog?status=${s}`} className="rounded-xl border border-hub-line p-4 hover:border-brand-red/40 transition-colors">
              <p className={`text-3xl font-extrabold ${TONE[s]}`}>{entries ? entries.filter((e) => e.status === s).length : '—'}</p>
              <p className="text-sm font-semibold text-white mt-1">{h(`status.catalog.${s}`)}</p>
            </Link>
          ))}
        </div>
      </Panel>

      <Panel title={h('publishing.portals')}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {PRO_LINKS.map((p) => (
            <a key={p.name} href={p.href} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-2 px-4 py-3.5 rounded-xl border border-brand-red/25 bg-hub-accent-soft font-bold text-white hover:border-brand-red transition-colors">
              {p.name} <ExternalLink size={16} className="text-brand-red" />
            </a>
          ))}
        </div>
      </Panel>

      <Link href="/admin/split-sheets" className="card p-5 flex items-center gap-4 hover:border-brand-red/40 transition-colors">
        <div className="w-11 h-11 rounded-xl bg-hub-accent-soft text-brand-red flex items-center justify-center"><Layers size={22} /></div>
        <div className="flex-1">
          <p className="font-bold text-white">{h('publishing.splitSheets')}</p>
          <p className="text-sm text-brand-gray-muted">{h('publishing.splitDesc')}</p>
        </div>
        <ArrowRight size={18} className="text-brand-red" />
      </Link>
    </div>
  );
}
