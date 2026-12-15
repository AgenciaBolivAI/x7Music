'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { hub, type CalItem } from '@/api/hubApi';
import { useHub, ymd, Panel, Empty } from './ui';

const TYPE_DOT: Record<CalItem['type'], string> = {
  task: 'bg-amber-500', meeting: 'bg-violet-500', release: 'bg-emerald-500',
  booking: 'bg-sky-500', gig: 'bg-rose-500', event: 'bg-blue-600',
};

/** Monday-first start of week. */
function startOfWeek(d: Date) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

function useCalendarItems(from: Date, to: Date) {
  const [items, setItems] = useState<CalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const f = ymd(from);
  const tt = ymd(to);
  const load = useCallback(() => {
    setLoading(true);
    hub.calendar(f, tt)
      .then((r) => setItems(r.data.items))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [f, tt]);
  useEffect(load, [load]);
  return { items, loading };
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const dayOf = (it: CalItem) => (it.allDay ? it.date.slice(0, 10) : ymd(new Date(it.date)));

/** Dashboard calendar: 1–2 week strip with month navigation, dots for busy days. Click a day → full calendar. */
export function MiniCalendar({ weeks = 2, href }: { weeks?: 1 | 2; href: string }) {
  const { h, locale } = useHub();
  const router = useRouter();
  const [anchor, setAnchor] = useState(() => startOfWeek(new Date()));
  const end = addDays(anchor, weeks * 7 - 1);
  const { items } = useCalendarItems(anchor, end);
  const today = ymd(new Date());
  const busy = useMemo(() => new Set(items.map(dayOf)), [items]);
  const letters = h('calendar.weekdays').split(',');
  const monthLabel = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(addDays(anchor, 3));

  return (
    <Panel
      title={<Link href={href} className="hover:underline">{h('dash.calendar')}</Link>}
      icon={<CalendarDays size={18} />}
      action={
        <div className="flex items-center gap-1 text-sm font-semibold text-white">
          <span className="mr-1">{cap(monthLabel)}</span>
          <button aria-label={h('calendar.prev')} onClick={() => setAnchor(addDays(anchor, -7 * weeks))} className="p-1 rounded-md hover:bg-white/5 text-brand-gray-muted">
            <ChevronLeft size={16} />
          </button>
          <button aria-label={h('calendar.next')} onClick={() => setAnchor(addDays(anchor, 7 * weeks))} className="p-1 rounded-md hover:bg-white/5 text-brand-gray-muted">
            <ChevronRight size={16} />
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-7 gap-y-2 text-center">
        {letters.map((l, i) => (
          <span key={i} className="text-xs font-semibold text-brand-gray-muted">{l}</span>
        ))}
        {Array.from({ length: weeks * 7 }).map((_, i) => {
          const d = addDays(anchor, i);
          const key = ymd(d);
          const isToday = key === today;
          return (
            <button
              key={key}
              onClick={() => router.push(`${href}?date=${key}`)}
              className="flex flex-col items-center gap-0.5 group"
              aria-label={key}
            >
              <span
                className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${
                  isToday ? 'bg-brand-red text-white' : 'text-white group-hover:bg-white/5'
                }`}
              >
                {d.getDate()}
              </span>
              <span className={`w-1 h-1 rounded-full ${busy.has(key) && !isToday ? 'bg-brand-red' : 'bg-transparent'}`} />
            </button>
          );
        })}
      </div>
    </Panel>
  );
}

/** Full month calendar + day agenda. */
export function MonthCalendar({ initialDate }: { initialDate?: string }) {
  const { h, locale, time } = useHub();
  const init = initialDate && /^\d{4}-\d{2}-\d{2}$/.test(initialDate) ? new Date(`${initialDate}T12:00:00`) : new Date();
  const [month, setMonth] = useState(() => new Date(init.getFullYear(), init.getMonth(), 1));
  const [selected, setSelected] = useState(ymd(init));
  const gridStart = startOfWeek(month);
  const lastOfMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  const gridEnd = addDays(startOfWeek(lastOfMonth), 6);
  const { items, loading } = useCalendarItems(gridStart, gridEnd);
  const byDay = useMemo(() => {
    const m = new Map<string, CalItem[]>();
    for (const it of items) {
      const k = dayOf(it);
      m.set(k, [...(m.get(k) ?? []), it]);
    }
    return m;
  }, [items]);
  const days: Date[] = [];
  for (let d = gridStart; d <= gridEnd; d = addDays(d, 1)) days.push(d);
  const today = ymd(new Date());
  const letters = h('calendar.weekdays').split(',');
  const monthLabel = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(month);
  const agenda = byDay.get(selected) ?? [];
  const selectedLabel = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${selected}T12:00:00`));

  const go = (delta: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + delta, 1));

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-5">
      <section className="card p-4 sm:p-5">
        <div className="flex items-center justify-between mb-4 gap-2">
          <h2 className="text-lg font-bold text-white">{cap(monthLabel)}</h2>
          <div className="flex items-center gap-1">
            <button
              onClick={() => { const n = new Date(); setMonth(new Date(n.getFullYear(), n.getMonth(), 1)); setSelected(ymd(n)); }}
              className="px-3 py-1.5 rounded-lg text-sm font-semibold border border-hub-line text-white hover:bg-white/5"
            >
              {h('calendar.today')}
            </button>
            <button aria-label={h('calendar.prev')} onClick={() => go(-1)} className="p-2 rounded-lg hover:bg-white/5 text-brand-gray-muted"><ChevronLeft size={18} /></button>
            <button aria-label={h('calendar.next')} onClick={() => go(1)} className="p-2 rounded-lg hover:bg-white/5 text-brand-gray-muted"><ChevronRight size={18} /></button>
          </div>
        </div>
        <div className="grid grid-cols-7 border-t border-l border-hub-line rounded-lg overflow-hidden">
          {letters.map((l, i) => (
            <div key={i} className="border-r border-b border-hub-line py-2 text-center text-xs font-semibold text-brand-gray-muted">{l}</div>
          ))}
          {days.map((d) => {
            const key = ymd(d);
            const list = byDay.get(key) ?? [];
            const inMonth = d.getMonth() === month.getMonth();
            const isSel = key === selected;
            return (
              <button
                key={key}
                onClick={() => setSelected(key)}
                className={`border-r border-b border-hub-line min-h-[64px] sm:min-h-[96px] p-1.5 text-left flex flex-col items-start justify-start transition-colors ${
                  isSel ? 'bg-hub-accent-soft' : 'hover:bg-white/[0.03]'
                } ${inMonth ? '' : 'opacity-45'}`}
              >
                <span
                  className={`inline-flex w-7 h-7 rounded-full items-center justify-center text-sm font-semibold ${
                    key === today ? 'bg-brand-red text-white' : 'text-white'
                  }`}
                >
                  {d.getDate()}
                </span>
                <div className="hidden sm:block space-y-0.5 mt-0.5 w-full">
                  {list.slice(0, 3).map((it) => (
                    <div key={it.id} className="flex items-center gap-1 text-[11px] text-white truncate">
                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${TYPE_DOT[it.type]}`} />
                      <span className="truncate">{it.title}</span>
                    </div>
                  ))}
                  {list.length > 3 && <div className="text-[11px] text-brand-gray-muted">{h('calendar.more', { n: list.length - 3 })}</div>}
                </div>
                {list.length > 0 && (
                  <div className="sm:hidden flex gap-0.5 mt-1 flex-wrap">
                    {list.slice(0, 4).map((it) => <span key={it.id} className={`w-1.5 h-1.5 rounded-full ${TYPE_DOT[it.type]}`} />)}
                  </div>
                )}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-4">
          {(Object.keys(TYPE_DOT) as CalItem['type'][]).map((k) => (
            <span key={k} className="flex items-center gap-1.5 text-xs text-brand-gray-muted">
              <span className={`w-2 h-2 rounded-full ${TYPE_DOT[k]}`} /> {h(`status.cal.${k}`)}
            </span>
          ))}
        </div>
      </section>

      <Panel title={cap(selectedLabel)}>
        {loading ? null : agenda.length === 0 ? (
          <Empty>{h('calendar.nothing')}</Empty>
        ) : (
          <ul className="space-y-2">
            {agenda.map((it) => (
              <li key={it.id}>
                <Link href={it.link} className="flex items-start gap-3 p-3 rounded-xl border border-hub-line hover:border-brand-red/40 transition-colors">
                  <span className={`mt-1.5 w-2.5 h-2.5 rounded-full shrink-0 ${TYPE_DOT[it.type]}`} />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-white">{it.title}</span>
                    <span className="block text-xs text-brand-gray-muted">
                      {h(`status.cal.${it.type}`)}{!it.allDay && ` · ${time(it.date)}`}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
