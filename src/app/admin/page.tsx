'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  CheckSquare, Layers, DollarSign, CalendarDays, Zap, Music, BarChart3, Radio, Clock, FileText, Users, Disc3, Upload, CheckCircle2, Receipt,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { hub, type HubTask, type Activity, type FinanceSummary } from '@/api/hubApi';
import { useHub, Kpi, Panel, MoreLink, Empty, Spinner } from '@/components/hub/ui';
import { MiniCalendar } from '@/components/hub/Calendar';
import { PRO_LINKS } from '@/components/hub/proLinks';
import BusinessAnalytics from '@/components/admin/BusinessAnalytics';
import TaskRow from '@/components/hub/TaskRow';

const PRO_ICON = { note: Music, bars: BarChart3, layers: Layers, radio: Radio } as const;
const ACT_ICON: Record<string, typeof Music> = {
  song: Music, contract: FileText, booking: Users, split: Layers, project: Disc3, file: Upload, task: CheckCircle2, invoice: Receipt,
};


export default function AdminHome() {
  const { user } = useAuth();
  const { h, date, ago } = useHub();
  const [tasks, setTasks] = useState<HubTask[] | null>(null);
  const [activeProjects, setActiveProjects] = useState<number | null>(null);
  const [fin, setFin] = useState<FinanceSummary | null>(null);
  const [reviewCount, setReviewCount] = useState<number | null>(null);
  const [activity, setActivity] = useState<Activity[] | null>(null);
  const { money } = useHub();

  const load = useCallback(() => {
    hub.tasks({ status: 'open' }).then((r) => setTasks(r.data.tasks)).catch(() => setTasks([]));
    hub.projects({ status: 'active' }).then((r) => setActiveProjects(r.data.projects.length)).catch(() => setActiveProjects(0));
    hub.finances({ status: 'sent' }).then((r) => setFin(r.data.summary)).catch(() => setFin(null));
    hub.requests({ status: 'review' }).then((r) => setReviewCount(r.data.requests.length)).catch(() => setReviewCount(0));
    hub.activity({ limit: '5' }).then((r) => setActivity(r.data.activity)).catch(() => setActivity([]));
  }, []);
  useEffect(load, [load]);

  const toggle = async (t: HubTask) => {
    try {
      await hub.updateTask(t._id, { status: t.status === 'done' ? 'open' : 'done' });
      setTasks((list) => (list ?? []).filter((x) => x._id !== t._id));
    } catch {
      toast.error(h('common.error'));
    }
  };

  const hr = new Date().getHours();
  const greet = hr < 12 ? h('greet.morning') : hr < 19 ? h('greet.afternoon') : h('greet.evening');
  const today = date(new Date(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl md:text-[40px] font-extrabold text-white tracking-tight leading-tight">
          {greet}, {user?.firstName}
        </h2>
        <p className="text-brand-gray-muted text-lg mt-1 first-letter:uppercase">{today}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Kpi label={h('dash.pendingTasks')} value={tasks?.length ?? '—'} icon={<CheckSquare size={22} />} href="/admin/tasks?status=open" />
        <Kpi label={h('dash.activeProjects')} value={activeProjects ?? '—'} icon={<Layers size={22} />} href="/admin/projects?status=active" />
        <Kpi
          label={h('dash.pendingBalances')}
          value={fin?.pendingCount ?? '—'}
          sub={fin ? money(fin.pendingTotal) : undefined}
          icon={<DollarSign size={22} />}
          href="/admin/finances?status=sent"
        />
        <Kpi label={h('dash.bookingRequests')} value={reviewCount ?? '—'} icon={<CalendarDays size={22} />} href="/admin/booking-requests?status=review" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1.25fr_1fr] gap-6 items-start">
        <Panel title={h('dash.pendingTasks')} action={<MoreLink href="/admin/tasks?status=open" label={h('common.viewAll')} />}>
          {tasks === null ? <Spinner /> : tasks.length === 0 ? (
            <Empty>{h('dash.noTasks')}</Empty>
          ) : (
            <ul className="divide-y divide-hub-line -my-1">
              {tasks.slice(0, 6).map((t) => <li key={t._id}><TaskRow task={t} onToggle={toggle} showAssignee /></li>)}
            </ul>
          )}
        </Panel>

        <div className="space-y-6">
          <Panel title={h('dash.quickAccess')} icon={<Zap size={18} />}>
            <div className="grid grid-cols-2 gap-3">
              {PRO_LINKS.map((p, i) => {
                const Icon = PRO_ICON[p.icon];
                return (
                  <a
                    key={p.name}
                    href={p.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl border border-brand-red/25 bg-hub-accent-soft text-white font-bold hover:border-brand-red transition-colors ${
                      i === PRO_LINKS.length - 1 && PRO_LINKS.length % 2 === 1 ? 'col-span-2' : ''
                    }`}
                  >
                    <Icon size={18} className="text-brand-red" /> {p.name}
                  </a>
                );
              })}
            </div>
          </Panel>

          <MiniCalendar weeks={2} href="/admin/calendar" />

          <Panel title={h('dash.recentActivity')} icon={<Clock size={18} />} action={<MoreLink href="/admin/activity" label={h('common.viewMore')} />}>
            {activity === null ? <Spinner /> : activity.length === 0 ? (
              <Empty>{h('dash.noActivity')}</Empty>
            ) : (
              <ul className="space-y-1">
                {activity.map((a) => {
                  const Icon = ACT_ICON[a.kind] ?? Clock;
                  return (
                    <li key={a._id}>
                      <Link href={a.link || '/admin/activity'} className="flex items-center gap-3 py-2 rounded-lg hover:bg-white/[0.03] -mx-2 px-2">
                        <Icon size={18} className="text-brand-red shrink-0" />
                        <span className="flex-1 min-w-0 text-sm font-medium text-white truncate">{a.message}</span>
                        <span className="text-xs text-brand-gray-muted whitespace-nowrap">{ago(a.createdAt)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      <div className="pt-4">
        <BusinessAnalytics />
      </div>
    </div>
  );
}
