'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Disc3, Check, X, Upload } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { hub, type HubProject, type Deliverable } from '@/api/hubApi';
import { getArtists } from '@/api/artistApi';
import { useHub, PageHeader, FilterPills, Spinner, Empty, Modal, Field, Progress, StatusChip } from './ui';
import UploadDialog from './UploadDialog';

type Form = { title: string; kind: string; artistId: string; status: string; releaseDate: string; coverUrl: string; notes: string; deliverables: string };

export const progressOf = (p: HubProject) =>
  p.deliverables.length ? (p.deliverables.filter((d) => d.done).length / p.deliverables.length) * 100 : 0;

export function DeliverableList({ project, canTick, canManage, onChange, columns = 1 }: {
  project: HubProject; canTick: boolean; canManage: boolean; onChange: (p: HubProject) => void; columns?: 1 | 2;
}) {
  const { h } = useHub();
  const [adding, setAdding] = useState('');
  const list = [...project.deliverables].sort((a, b) => a.order - b.order);

  const tick = async (d: Deliverable) => {
    if (!canTick) return;
    try {
      const { data } = await hub.updateDeliverable(d._id, { done: !d.done });
      onChange({ ...project, deliverables: project.deliverables.map((x) => (x._id === d._id ? data.deliverable : x)) });
    } catch { toast.error(h('common.error')); }
  };
  const add = async () => {
    if (!adding.trim()) return;
    try {
      const { data } = await hub.addDeliverable(project._id, adding.trim());
      onChange({ ...project, deliverables: [...project.deliverables, data.deliverable] });
      setAdding('');
    } catch { toast.error(h('common.error')); }
  };
  const remove = async (d: Deliverable) => {
    try {
      await hub.deleteDeliverable(d._id);
      onChange({ ...project, deliverables: project.deliverables.filter((x) => x._id !== d._id) });
    } catch { toast.error(h('common.error')); }
  };

  return (
    <div>
      {list.length === 0 ? (
        <p className="text-sm text-brand-gray-muted py-2">{h('dash.noDeliverables')}</p>
      ) : (
        <ul className={`grid gap-x-8 gap-y-1 ${columns === 2 ? 'sm:grid-cols-2' : ''}`}>
          {list.map((d) => (
            <li key={d._id} className="flex items-center gap-3 py-1.5 group">
              <button
                onClick={() => tick(d)}
                disabled={!canTick}
                aria-label={d.title}
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                  d.done ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-300'
                } ${canTick ? 'hover:border-emerald-500' : 'cursor-default'}`}
              >
                {d.done && <Check size={12} strokeWidth={3} />}
              </button>
              <span className={`flex-1 text-sm ${d.done ? 'text-white' : 'text-white'}`}>{d.title}</span>
              {canManage && (
                <button onClick={() => remove(d)} className="opacity-0 group-hover:opacity-100 p-1 text-brand-gray-muted hover:text-red-500" aria-label={h('common.delete')}>
                  <X size={14} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {canManage && (
        <div className="flex gap-2 mt-2">
          <input className="input py-2 text-sm" value={adding} placeholder={h('projects.addDeliverable')} onChange={(e) => setAdding(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} maxLength={200} />
          <button className="btn-outline px-3 py-2" onClick={add} aria-label={h('common.add')}><Plus size={16} /></button>
        </div>
      )}
    </div>
  );
}

export default function ProjectsBoard() {
  const { user } = useAuth();
  const { h, date } = useHub();
  const router = useRouter();
  const sp = useSearchParams();
  const admin = user?.role === 'admin';
  const staff = admin || user?.role === 'team';
  const base = admin ? '/admin' : '/portal';
  const status = sp.get('status') || 'active';
  const [projects, setProjects] = useState<HubProject[] | null>(null);
  const [artists, setArtists] = useState<{ _id: string; name: string }[]>([]);
  const [editing, setEditing] = useState<HubProject | 'new' | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [uploadFor, setUploadFor] = useState<HubProject | null>(null);

  const load = useCallback(() => {
    setProjects(null);
    hub.projects({ status: status === 'all' ? undefined : status }).then((r) => setProjects(r.data.projects)).catch(() => setProjects([]));
  }, [status]);
  useEffect(load, [load]);
  useEffect(() => {
    if (admin) getArtists(true).then((r) => setArtists(r.data.artists ?? [])).catch(() => {});
  }, [admin]);

  const openEdit = (p: HubProject | 'new') => {
    setEditing(p);
    setForm(
      p === 'new'
        ? { title: '', kind: 'single', artistId: '', status: 'planning', releaseDate: '', coverUrl: '', notes: '', deliverables: h('projects.defaultDeliverables') }
        : { title: p.title, kind: p.kind, artistId: p.artistId ?? '', status: p.status, releaseDate: p.releaseDate ?? '', coverUrl: p.coverUrl ?? '', notes: p.notes ?? '', deliverables: '' }
    );
  };
  const save = async () => {
    if (!form || !form.title.trim()) { toast.error(h('common.required')); return; }
    const body: Record<string, unknown> = {
      title: form.title.trim(), kind: form.kind, artistId: form.artistId || null, status: form.status,
      releaseDate: form.releaseDate || null, coverUrl: form.coverUrl.trim() || null, notes: form.notes || null,
    };
    try {
      if (editing === 'new') {
        body.deliverables = form.deliverables.split('\n').map((s) => s.trim()).filter(Boolean);
        await hub.createProject(body);
      } else if (editing) await hub.updateProject(editing._id, body);
      toast.success(h('common.saved'));
      setEditing(null);
      load();
    } catch { toast.error(h('common.error')); }
  };
  const remove = async (p: HubProject) => {
    if (!window.confirm(h('common.confirmDelete'))) return;
    try { await hub.deleteProject(p._id); load(); } catch { toast.error(h('common.error')); }
  };
  const replace = (p: HubProject) => setProjects((l) => (l ?? []).map((x) => (x._id === p._id ? p : x)));

  return (
    <div>
      <PageHeader
        title={h('projects.title')}
        subtitle={staff ? h('projects.subtitle') : h('projects.mineSubtitle')}
        action={admin && <button className="btn-primary gap-2" onClick={() => openEdit('new')}><Plus size={18} /> {h('projects.new')}</button>}
      />
      <FilterPills
        value={status}
        onChange={(v) => router.replace(`?status=${v}`)}
        options={[
          { value: 'active', label: h('projects.active') },
          ...['planning', 'production', 'release', 'released'].map((s) => ({ value: s, label: h(`status.project.${s}`) })),
          { value: 'all', label: h('common.all') },
        ]}
      />
      {projects === null ? <Spinner /> : projects.length === 0 ? (
        <section className="card"><Empty>{user?.role === 'artist' && !user.artistId ? h('dash.notLinked') : h('projects.empty')}</Empty></section>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-5">
          {projects.map((p) => (
            <article key={p._id} className="card p-5 flex flex-col gap-4">
              <div className="flex items-start gap-4">
                {p.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.coverUrl} alt="" className="w-16 h-16 rounded-xl object-cover shrink-0" />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-hub-accent-soft text-brand-red flex items-center justify-center shrink-0"><Disc3 size={28} /></div>
                )}
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-white text-lg leading-snug">{p.title}</h3>
                  <p className="text-sm text-brand-gray-muted">
                    {p.artist?.name ?? h('projects.noArtist')} · {h(`status.kind.${p.kind}`)}
                    {p.releaseDate && ` · ${date(p.releaseDate)}`}
                  </p>
                  <div className="mt-1.5"><StatusChip group="project" value={p.status} /></div>
                </div>
                {admin && (
                  <div className="flex shrink-0 -mr-2 -mt-1">
                    <button onClick={() => openEdit(p)} className="p-2 rounded-lg text-brand-gray-muted hover:text-white hover:bg-white/5" aria-label={h('common.edit')}><Pencil size={16} /></button>
                    <button onClick={() => remove(p)} className="p-2 rounded-lg text-brand-gray-muted hover:text-red-500 hover:bg-red-500/10" aria-label={h('common.delete')}><Trash2 size={16} /></button>
                  </div>
                )}
              </div>
              <div>
                <p className="text-xs font-semibold text-brand-gray-muted mb-1.5">
                  {h('projects.progress', { done: p.deliverables.filter((d) => d.done).length, total: p.deliverables.length })}
                </p>
                <Progress value={progressOf(p)} />
              </div>
              <DeliverableList project={p} canTick={staff} canManage={admin} onChange={replace} />
              <div className="flex items-center gap-4 pt-1 mt-auto border-t border-hub-line">
                {staff && (
                  <Link href={`${base}/tasks?status=all&project=${p._id}`} className="pt-3 text-sm font-semibold text-brand-red hover:underline">{h('projects.tasks')}</Link>
                )}
                <Link href={`${base}/files?project=${p._id}`} className="pt-3 text-sm font-semibold text-brand-red hover:underline">{h('projects.files')}</Link>
                <button onClick={() => setUploadFor(p)} className="pt-3 ml-auto text-sm font-semibold text-white inline-flex items-center gap-1.5 hover:text-brand-red">
                  <Upload size={15} /> {h('common.upload')}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <UploadDialog
        open={!!uploadFor}
        onClose={() => setUploadFor(null)}
        projects={uploadFor ? [uploadFor] : []}
        defaultProjectId={uploadFor?._id}
        defaultKind={user?.role === 'artist' ? 'demo' : 'other'}
      />

      <Modal open={!!editing && !!form} onClose={() => setEditing(null)} title={editing === 'new' ? h('projects.new') : h('projects.editTitle')} wide>
        {form && (
          <div className="space-y-4">
            <Field label={h('projects.fTitle')}>
              <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={200} autoFocus />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label={h('projects.fArtist')}>
                <select className="input" value={form.artistId} onChange={(e) => setForm({ ...form, artistId: e.target.value })}>
                  <option value="">{h('projects.noArtist')}</option>
                  {artists.map((a) => <option key={a._id} value={a._id}>{a.name}</option>)}
                </select>
              </Field>
              <Field label={h('projects.fKind')}>
                <select className="input" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
                  {['single', 'ep', 'album'].map((k) => <option key={k} value={k}>{h(`status.kind.${k}`)}</option>)}
                </select>
              </Field>
              <Field label={h('projects.fStatus')}>
                <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  {['planning', 'production', 'release', 'released', 'archived'].map((k) => <option key={k} value={k}>{h(`status.project.${k}`)}</option>)}
                </select>
              </Field>
              <Field label={h('projects.fRelease')}>
                <input type="date" className="input" value={form.releaseDate} onChange={(e) => setForm({ ...form, releaseDate: e.target.value })} />
              </Field>
            </div>
            <Field label={h('projects.fCover')}>
              <input className="input" type="url" value={form.coverUrl} onChange={(e) => setForm({ ...form, coverUrl: e.target.value })} placeholder="https://" />
            </Field>
            <Field label={h('projects.fNotes')}>
              <textarea className="input min-h-[70px]" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} maxLength={4000} />
            </Field>
            {editing === 'new' && (
              <Field label={h('projects.fDeliverables')}>
                <textarea className="input min-h-[110px]" value={form.deliverables} onChange={(e) => setForm({ ...form, deliverables: e.target.value })} />
              </Field>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <button className="btn-ghost" onClick={() => setEditing(null)}>{h('common.cancel')}</button>
              <button className="btn-primary" onClick={save}>{h('common.save')}</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
