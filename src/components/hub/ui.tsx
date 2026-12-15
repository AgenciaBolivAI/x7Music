'use client';

import Link from 'next/link';
import { useEffect, type ReactNode } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

/** Replace {name} placeholders. */
export function fmt(s: string, vars: Record<string, string | number> = {}) {
  return s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`));
}

export function useHub() {
  const { t, language, setLanguage } = useLanguage();
  const locale = language === 'es' ? 'es-PR' : 'en-US';
  const h = (key: string, vars?: Record<string, string | number>) => fmt(t(`hub.${key}`), vars);
  const money = (cents: number, exact = false) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: exact ? 2 : 2, maximumFractionDigits: 2 }).format((cents || 0) / 100);
  const date = (d: string | Date, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) =>
    new Intl.DateTimeFormat(locale, { timeZone: typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) ? 'UTC' : undefined, ...opts }).format(
      typeof d === 'string' ? new Date(/^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d}T00:00:00Z` : d) : d
    );
  const time = (d: string | Date) => new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(new Date(d));
  const ago = (iso: string) => {
    const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
    if (mins < 1) return h('common.justNow');
    if (mins < 60) return h('common.minAgo', { n: mins });
    const hrs = Math.round(mins / 60);
    if (hrs < 24) return h('common.hAgo', { n: hrs });
    const days = Math.round(hrs / 24);
    if (days === 1) return h('common.yesterday');
    if (days < 7) return h('common.dAgo', { n: days });
    return date(iso, { day: 'numeric', month: 'short' });
  };
  return { t, h, language, setLanguage, locale, money, date, time, ago };
}

/** Local YYYY-MM-DD for a Date. */
export function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** "Hoy" / "Mañana" / "24 ene" chip for a due date, red when due today or overdue. */
export function DueChip({ due, done }: { due?: string | null; done?: boolean }) {
  const { h, date } = useHub();
  if (!due) return <span className="chip chip-gray">{h('common.noDate')}</span>;
  const today = ymd(new Date());
  const tmr = ymd(new Date(Date.now() + 86_400_000));
  if (!done && due < today) return <span className="chip chip-red">{h('common.overdue')}</span>;
  if (due === today) return <span className={`chip ${done ? 'chip-gray' : 'chip-red'}`}>{h('common.today')}</span>;
  if (due === tmr) return <span className="chip chip-blue">{h('common.tomorrow')}</span>;
  return <span className="chip chip-gray">{date(due, { day: 'numeric', month: 'short' })}</span>;
}

const TONES: Record<string, string> = {
  review: 'chip-green', quoted: 'chip-blue', accepted: 'chip-green', declined: 'chip-red', cancelled: 'chip-gray',
  planning: 'chip-gray', production: 'chip-blue', release: 'chip-amber', released: 'chip-green', archived: 'chip-gray',
  draft: 'chip-gray', sent: 'chip-amber', paid: 'chip-green', void: 'chip-gray',
  open: 'chip-amber', done: 'chip-green', pending: 'chip-amber', viewed: 'chip-amber', signed: 'chip-green',
};
export function StatusChip({ group, value }: { group: string; value: string }) {
  const { h } = useHub();
  return <span className={`chip ${TONES[value] ?? 'chip-gray'}`}>{h(`status.${group}.${value}`)}</span>;
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 flex-wrap mb-6">
      <div className="min-w-0">
        <h1 className="text-2xl md:text-[28px] font-heading font-bold text-white tracking-tight">{title}</h1>
        {subtitle && <p className="text-brand-gray-muted mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Panel({ title, icon, action, children, className = '' }: {
  title?: ReactNode; icon?: ReactNode; action?: ReactNode; children: ReactNode; className?: string;
}) {
  return (
    <section className={`card p-5 ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="flex items-center gap-2 text-[17px] font-bold text-white">
            {icon && <span className="text-brand-red">{icon}</span>}
            {title}
          </h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function MoreLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="text-brand-red text-sm font-semibold inline-flex items-center gap-1 hover:underline whitespace-nowrap">
      {label} <ArrowRight size={14} />
    </Link>
  );
}

export function Kpi({ label, value, sub, icon, href }: { label: string; value: ReactNode; sub?: string; icon: ReactNode; href: string }) {
  return (
    <Link href={href} className="card p-5 flex items-start gap-4 hover:border-brand-red/40 hover:-translate-y-0.5 transition-all">
      <div className="w-11 h-11 rounded-xl bg-hub-accent-soft text-brand-red flex items-center justify-center shrink-0">{icon}</div>
      <div className="min-w-0">
        <p className="text-[15px] font-semibold text-white leading-snug">{label}</p>
        <p className="text-3xl font-extrabold text-white mt-1 leading-none">{value}</p>
        {sub && <p className="text-brand-gray-muted text-sm mt-1.5">{sub}</p>}
      </div>
    </Link>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="text-brand-gray-muted text-sm py-6 text-center">{children}</p>;
}

export function Spinner() {
  return (
    <div className="flex justify-center py-10">
      <div className="w-7 h-7 border-2 border-brand-red border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

export function Progress({ value }: { value: number }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 h-2 rounded-full bg-brand-gray-light overflow-hidden">
        <div className="h-full rounded-full bg-brand-red transition-all" style={{ width: `${v}%` }} />
      </div>
      <span className="text-xs font-semibold text-white tabular-nums">{v}%</span>
    </div>
  );
}

export function Modal({ open, title, onClose, children, wide }: {
  open: boolean; title: string; onClose: () => void; children: ReactNode; wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className={`relative card w-full ${wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'} max-h-[92vh] overflow-y-auto rounded-b-none sm:rounded-2xl`}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-hub-line sticky top-0 bg-brand-gray z-10">
          <h3 className="text-lg font-bold text-white">{title}</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg text-brand-gray-muted hover:text-white hover:bg-white/5" aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="block text-xs text-brand-gray-muted mt-1">{hint}</span>}
    </label>
  );
}

/** Pill filter tabs that live in the URL (?status=…) so dashboard tiles deep-link into them. */
export function FilterPills({ options, value, onChange }: {
  options: { value: string; label: string; count?: number }[]; value: string; onChange: (v: string) => void;
}) {
  return (
    <div className="flex gap-2 flex-wrap mb-5">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`px-3.5 py-1.5 rounded-full text-sm font-semibold border transition-colors ${
            value === o.value
              ? 'bg-brand-red border-brand-red text-white'
              : 'bg-brand-gray border-hub-line text-brand-gray-muted hover:text-white'
          }`}
        >
          {o.label}
          {o.count !== undefined && <span className="ml-1.5 opacity-80">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

export const initials = (first?: string, last?: string) =>
  `${(first || '?').charAt(0)}${(last || '').charAt(0)}`.toUpperCase();

export function Avatar({ first, last, src, size = 36 }: { first?: string; last?: string; src?: string | null; size?: number }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" className="rounded-full object-cover shrink-0" style={{ width: size, height: size }} />;
  }
  return (
    <span
      className="rounded-full bg-slate-700 text-white font-bold flex items-center justify-center shrink-0 hub-on-dark"
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {initials(first, last)}
    </span>
  );
}
