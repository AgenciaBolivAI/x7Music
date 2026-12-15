'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { hub, type HubTask, type Person, type HubProject } from '@/api/hubApi';
import { useHub, PageHeader, FilterPills, Spinner, Empty, Modal, Field } from './ui';
import TaskRow from './TaskRow';

type Form = { title: string; description: string; category: string; dueDate: string; assigneeId: string; projectId: string };
const blank: Form = { title: '', description: '', category: '', dueDate: '', assigneeId: '', projectId: '' };

export default function TasksBoard({ admin }: { admin: boolean }) {
  const { h } = useHub();
  const router = useRouter();
  const sp = useSearchParams();
  const status = sp.get('status') || 'open';
  const [tasks, setTasks] = useState<HubTask[] | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  const [projects, setProjects] = useState<HubProject[]>([]);
  const [editing, setEditing] = useState<HubTask | 'new' | null>(null);
  const [form, setForm] = useState<Form>(blank);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setTasks(null);
    hub.tasks({ status: status === 'all' ? undefined : status, project: sp.get('project') ?? undefined })
      .then((r) => setTasks(r.data.tasks))
      .catch(() => setTasks([]));
  }, [status, sp]);
  useEffect(load, [load]);
  useEffect(() => {
    if (!admin) return;
    hub.people().then((r) => setPeople(r.data.people.filter((p) => p.role !== 'client'))).catch(() => {});
    hub.projects().then((r) => setProjects(r.data.projects)).catch(() => {});
  }, [admin]);

  const setStatus = (v: string) => router.replace(`?status=${v}`);

  const toggle = async (t: HubTask) => {
    try {
      const { data } = await hub.updateTask(t._id, { status: t.status === 'done' ? 'open' : 'done' });
      setTasks((list) =>
        (list ?? [])
          .map((x) => (x._id === t._id ? data.task : x))
          .filter((x) => status === 'all' || (status === 'done' ? x.status === 'done' : x.status === 'open'))
      );
    } catch {
      toast.error(h('common.error'));
    }
  };

  const openEdit = (t: HubTask | 'new') => {
    setEditing(t);
    setForm(
      t === 'new'
        ? blank
        : {
            title: t.title, description: t.description ?? '', category: t.category ?? '', dueDate: t.dueDate ?? '',
            assigneeId: t.assigneeId ?? '', projectId: t.projectId ?? '',
          }
    );
  };

  const save = async () => {
    if (!form.title.trim()) { toast.error(h('common.required')); return; }
    setSaving(true);
    const body = {
      title: form.title.trim(), description: form.description || null, category: form.category || null,
      dueDate: form.dueDate || null, assigneeId: form.assigneeId || null, projectId: form.projectId || null,
    };
    try {
      if (editing === 'new') await hub.createTask(body);
      else if (editing) await hub.updateTask(editing._id, body);
      toast.success(h('common.saved'));
      setEditing(null);
      load();
    } catch {
      toast.error(h('common.error'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (t: HubTask) => {
    if (!window.confirm(h('common.confirmDelete'))) return;
    try {
      await hub.deleteTask(t._id);
      setTasks((l) => (l ?? []).filter((x) => x._id !== t._id));
    } catch {
      toast.error(h('common.error'));
    }
  };

  return (
    <div>
      <PageHeader
        title={h('tasks.title')}
        subtitle={admin ? h('tasks.subtitle') : h('tasks.mineSubtitle')}
        action={admin && (
          <button className="btn-primary gap-2" onClick={() => openEdit('new')}><Plus size={18} /> {h('tasks.new')}</button>
        )}
      />
      <FilterPills
        value={status}
        onChange={setStatus}
        options={[
          { value: 'open', label: h('tasks.open') },
          { value: 'today', label: h('tasks.todayF') },
          { value: 'overdue', label: h('tasks.overdueF') },
          { value: 'done', label: h('tasks.done') },
          { value: 'all', label: h('common.all') },
        ]}
      />
      <section className="card px-5 py-2">
        {tasks === null ? <Spinner /> : tasks.length === 0 ? <Empty>{h('tasks.empty')}</Empty> : (
          <ul className="divide-y divide-hub-line">
            {tasks.map((t) => (
              <li key={t._id} className="flex items-center gap-2">
                <div className="flex-1 min-w-0"><TaskRow task={t} onToggle={toggle} showAssignee={admin} /></div>
                {admin && (
                  <div className="flex shrink-0">
                    <button onClick={() => openEdit(t)} className="p-2 rounded-lg text-brand-gray-muted hover:text-white hover:bg-white/5" aria-label={h('common.edit')}><Pencil size={16} /></button>
                    <button onClick={() => remove(t)} className="p-2 rounded-lg text-brand-gray-muted hover:text-red-500 hover:bg-red-500/10" aria-label={h('common.delete')}><Trash2 size={16} /></button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? h('tasks.new') : h('tasks.editTitle')}>
        <div className="space-y-4">
          <Field label={h('tasks.fTitle')}>
            <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={200} autoFocus />
          </Field>
          <Field label={h('tasks.fDescription')}>
            <textarea className="input min-h-[80px]" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={2000} />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label={h('tasks.fDue')}>
              <input type="date" className="input" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
            </Field>
            <Field label={h('tasks.fCategory')}>
              <input className="input" value={form.category} placeholder={h('tasks.categoryPh')} onChange={(e) => setForm({ ...form, category: e.target.value })} maxLength={40} />
            </Field>
            <Field label={h('tasks.fAssignee')}>
              <select className="input" value={form.assigneeId} onChange={(e) => setForm({ ...form, assigneeId: e.target.value })}>
                <option value="">{h('tasks.unassigned')}</option>
                {people.map((p) => (
                  <option key={p._id} value={p._id}>{`${p.firstName} ${p.lastName}`.trim() || p.email} · {h(`roles.${p.role}`)}</option>
                ))}
              </select>
            </Field>
            <Field label={h('tasks.fProject')}>
              <select className="input" value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}>
                <option value="">{h('common.none')}</option>
                {projects.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}
              </select>
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button className="btn-ghost" onClick={() => setEditing(null)}>{h('common.cancel')}</button>
            <button className="btn-primary" onClick={save} disabled={saving}>{h('common.save')}</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
