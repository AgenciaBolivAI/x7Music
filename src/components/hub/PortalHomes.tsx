'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Upload, CheckSquare, Rocket, CalendarCheck, Wallet, Layers, Video, FileText, Disc3 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { hub, type HubTask, type HubProject, type HubMeeting, type BookingRequest, type FinanceSummary } from '@/api/hubApi';
import { useHub, Panel, MoreLink, Empty, Spinner, Progress, Avatar, StatusChip } from './ui';
import { MiniCalendar } from './Calendar';
import TaskRow from './TaskRow';
import UploadDialog from './UploadDialog';
import BookingRequestForm from './BookingRequestForm';
import { DeliverableList, progressOf } from './ProjectsBoard';

function useMyTasks() {
  const [tasks, setTasks] = useState<HubTask[] | null>(null);
  const { h } = useHub();
  useEffect(() => { hub.tasks({ status: 'open' }).then((r) => setTasks(r.data.tasks)).catch(() => setTasks([])); }, []);
  const toggle = async (t: HubTask) => {
    try {
      await hub.updateTask(t._id, { status: 'done' });
      setTasks((l) => (l ?? []).filter((x) => x._id !== t._id));
    } catch { toast.error(h('common.error')); }
  };
  return { tasks, toggle };
}

/* ── Artist ─────────────────────────────────────────────────────────────── */
export function ArtistHome() {
  const { user } = useAuth();
  const { h, date, money } = useHub();
  const { tasks, toggle } = useMyTasks();
  const [projects, setProjects] = useState<HubProject[] | null>(null);
  const [fin, setFin] = useState<FinanceSummary | null>(null);
  const [upload, setUpload] = useState(false);
  useEffect(() => {
    hub.projects({ status: 'active' }).then((r) => setProjects(r.data.projects)).catch(() => setProjects([]));
    hub.finances().then((r) => setFin(r.data.summary)).catch(() => setFin(null));
  }, []);
  const next = (projects ?? [])[0];

  return (
    <div className="space-y-6">
      <section className="card p-5 flex items-center gap-4 flex-wrap">
        <Avatar first={user?.firstName} last={user?.lastName} src={user?.avatarUrl} size={64} />
        <div className="flex-1 min-w-0">
          <h2 className="text-2xl font-extrabold text-white truncate">{user?.firstName} {user?.lastName}</h2>
          <p className="text-brand-gray-muted">{h('dash.artistLabel')}</p>
        </div>
        <button className="btn-primary gap-2" onClick={() => setUpload(true)}><Upload size={18} /> {h('dash.uploadDemo')}</button>
      </section>
      {!user?.artistId && <p className="card px-5 py-3 text-sm text-brand-gray-muted">{h('dash.notLinked')}</p>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <MiniCalendar weeks={1} href="/portal/calendar" />
        <Panel title={h('dash.myTasks')} icon={<CheckSquare size={18} />} action={<MoreLink href="/portal/tasks" label={h('common.viewAll')} />}>
          {tasks === null ? <Spinner /> : tasks.length === 0 ? <Empty>{h('dash.noTasks')}</Empty> : (
            <ul className="divide-y divide-hub-line -my-2">{tasks.slice(0, 4).map((t) => <li key={t._id}><TaskRow task={t} onToggle={toggle} /></li>)}</ul>
          )}
        </Panel>
        <Panel title={h('dash.launch')} icon={<Rocket size={18} />} action={next && <MoreLink href="/portal/projects" label={h('common.viewDetail')} />}>
          {projects === null ? <Spinner /> : !next ? <Empty>{h('dash.noLaunch')}</Empty> : (
            <Link href="/portal/projects" className="flex items-center gap-4">
              {next.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={next.coverUrl} alt="" className="w-20 h-20 rounded-xl object-cover shrink-0" />
              ) : (
                <div className="w-20 h-20 rounded-xl bg-hub-accent-soft text-brand-red flex items-center justify-center shrink-0"><Disc3 size={32} /></div>
              )}
              <div className="flex-1 min-w-0">
                <p className="font-bold text-white text-lg truncate">{next.title}</p>
                <p className="text-sm text-brand-gray-muted mb-2">
                  {h(`status.kind.${next.kind}`)}{next.releaseDate && ` · ${h('dash.releaseOn', { date: date(next.releaseDate) })}`}
                </p>
                <Progress value={progressOf(next)} />
              </div>
            </Link>
          )}
        </Panel>
        <Panel title={h('dash.account')} icon={<Wallet size={18} />}>
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-sm text-brand-gray-muted">{h('dash.pendingBalance')}</p>
              <p className="text-3xl font-extrabold text-white mt-1">{fin ? money(fin.pendingTotal) : '—'}</p>
            </div>
            <Link href="/portal/account" className="btn-outline py-2 px-4 text-sm">{h('common.viewDetail')}</Link>
          </div>
        </Panel>
      </div>
      <UploadDialog open={upload} onClose={() => setUpload(false)} defaultKind="demo" projects={projects ?? []} />
    </div>
  );
}

/* ── Team ───────────────────────────────────────────────────────────────── */
export function TeamHome() {
  const { h, date, time } = useHub();
  const { tasks, toggle } = useMyTasks();
  const [meeting, setMeeting] = useState<HubMeeting | null | undefined>(undefined);
  const [projects, setProjects] = useState<HubProject[] | null>(null);
  const [sel, setSel] = useState('');
  const [upload, setUpload] = useState(false);
  useEffect(() => {
    hub.meetings({ when: 'upcoming' }).then((r) => setMeeting(r.data.meetings[0] ?? null)).catch(() => setMeeting(null));
    hub.projects({ status: 'active' }).then((r) => { setProjects(r.data.projects); setSel(r.data.projects[0]?._id ?? ''); }).catch(() => setProjects([]));
  }, []);
  const project = (projects ?? []).find((p) => p._id === sel);
  const replace = useCallback((p: HubProject) => setProjects((l) => (l ?? []).map((x) => (x._id === p._id ? p : x))), []);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-3xl font-extrabold text-white">{h('dash.teamTitle')}</h2>
          <p className="text-brand-gray-muted">{h('dash.teamSub')}</p>
        </div>
        <button className="btn-primary gap-2" onClick={() => setUpload(true)}><Upload size={18} /> {h('dash.uploadVideo')}</button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-6 items-start">
        <Panel title={h('dash.assigned')} icon={<CheckSquare size={18} />} action={<MoreLink href="/portal/tasks" label={h('common.viewAll')} />}>
          {tasks === null ? <Spinner /> : tasks.length === 0 ? <Empty>{h('dash.noTasks')}</Empty> : (
            <ul className="divide-y divide-hub-line -my-2">{tasks.slice(0, 5).map((t) => <li key={t._id}><TaskRow task={t} onToggle={toggle} /></li>)}</ul>
          )}
        </Panel>
        <Panel title={h('dash.meeting')} icon={<CalendarCheck size={18} />} action={<MoreLink href="/portal/meetings" label={h('common.viewAll')} />}>
          {meeting === undefined ? <Spinner /> : meeting === null ? <Empty>{h('dash.noMeeting')}</Empty> : (
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-bold text-white">{meeting.title}</p>
                <p className="text-sm text-brand-gray-muted first-letter:uppercase">{date(meeting.startsAt, { weekday: 'long', day: 'numeric', month: 'short' })}, {time(meeting.startsAt)}</p>
              </div>
              {meeting.joinUrl && (
                <a href={meeting.joinUrl} target="_blank" rel="noopener noreferrer" className="btn-outline py-2 px-4 text-sm shrink-0 gap-1.5"><Video size={15} /> {h('dash.join')}</a>
              )}
            </div>
          )}
        </Panel>
      </div>
      <Panel
        title={h('dash.deliverables')}
        icon={<Layers size={18} />}
        action={projects && projects.length > 0 && (
          <select className="input py-1.5 w-auto max-w-[220px] text-sm" value={sel} onChange={(e) => setSel(e.target.value)} aria-label={h('dash.selectProject')}>
            {projects.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}
          </select>
        )}
      >
        {projects === null ? <Spinner /> : !project ? <Empty>{h('dash.noProjects')}</Empty> : (
          <DeliverableList project={project} canTick canManage={false} onChange={replace} columns={2} />
        )}
      </Panel>
      <UploadDialog open={upload} onClose={() => setUpload(false)} defaultKind="video" projects={projects ?? []} defaultProjectId={sel || undefined} />
    </div>
  );
}

/* ── Client ─────────────────────────────────────────────────────────────── */
export function QuoteCard({ r }: { r: BookingRequest }) {
  const { h, date, money } = useHub();
  return (
    <div className="space-y-3">
      <StatusChip group="request" value={r.status} />
      <dl className="text-sm space-y-1.5">
        <div className="flex gap-2"><dt className="font-bold text-white">{h('client.request')}:</dt><dd className="text-white">#BK-{r.number}</dd></div>
        <div className="flex gap-2"><dt className="font-bold text-white">{h('client.artist')}:</dt><dd className="text-white">{r.artist?.name ?? '—'}</dd></div>
        <div className="flex gap-2"><dt className="font-bold text-white">{h('client.event')}:</dt><dd className="text-white truncate">{r.eventName}</dd></div>
        <div className="flex gap-2"><dt className="font-bold text-white">{h('client.date')}:</dt><dd className="text-white">{date(r.eventDate)}</dd></div>
        {r.quoteAmount != null && <div className="flex gap-2"><dt className="font-bold text-white">{h('requests.amount')}:</dt><dd className="text-white font-bold">{money(r.quoteAmount)}</dd></div>}
      </dl>
    </div>
  );
}

export function ClientHome() {
  const { h } = useHub();
  const [latest, setLatest] = useState<BookingRequest | null | undefined>(undefined);
  const load = () => hub.requests().then((r) => setLatest(r.data.requests[0] ?? null)).catch(() => setLatest(null));
  useEffect(() => { load(); }, []);
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-6 items-start">
        <Panel title={h('client.requestTitle')}>
          <BookingRequestForm onSent={(r) => setLatest(r)} />
        </Panel>
        <Panel title={h('client.quoteStatus')} icon={<FileText size={18} />}>
          {latest === undefined ? <Spinner /> : latest === null ? <Empty>{h('client.noRequests')}</Empty> : (
            <>
              <QuoteCard r={latest} />
              <Link href={latest.status === 'quoted' ? '/portal/quotes' : '/portal/requests'} className="btn-outline w-full mt-5 py-2.5 text-sm">
                {h('common.viewDetail')} →
              </Link>
            </>
          )}
        </Panel>
      </div>
    </div>
  );
}

