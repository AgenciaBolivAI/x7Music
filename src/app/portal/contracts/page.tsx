'use client';

import { useEffect, useState } from 'react';
import { PenLine, FileDown } from 'lucide-react';
import { hub, type MyContract } from '@/api/hubApi';
import { useHub, PageHeader, Spinner, Empty, StatusChip } from '@/components/hub/ui';

export default function ContractsPage() {
  const { h, date } = useHub();
  const [rows, setRows] = useState<MyContract[] | null>(null);
  useEffect(() => { hub.contracts().then((r) => setRows(r.data.contracts)).catch(() => setRows([])); }, []);
  return (
    <div>
      <PageHeader title={h('contracts.title')} subtitle={h('contracts.subtitle')} />
      <section className="card px-5 py-1">
        {rows === null ? <Spinner /> : rows.length === 0 ? <Empty>{h('contracts.empty')}</Empty> : (
          <ul className="divide-y divide-hub-line">
            {rows.map((c) => (
              <li key={c._id} className="py-4 flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-white">{c.title}</p>
                  <p className="text-sm text-brand-gray-muted">{date(c.createdAt)}{c.myRole && ` · ${c.myRole}`}{c.signedAt && ` · ${date(c.signedAt)}`}</p>
                </div>
                <StatusChip group="contract" value={c.myStatus} />
                {c.myStatus !== 'signed' ? (
                  <a href={c.signUrl} className="btn-primary py-2 text-sm gap-1.5"><PenLine size={15} /> {h('contracts.sign')}</a>
                ) : (
                  <a href={c.pdfUrl} target="_blank" rel="noopener noreferrer" className="btn-outline py-2 text-sm gap-1.5"><FileDown size={15} /> {h('contracts.viewPdf')}</a>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
