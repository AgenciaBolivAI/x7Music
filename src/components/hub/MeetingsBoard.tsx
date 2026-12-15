'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Video, MapPin, Users } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { hub, type HubMeeting, type Person, type HubProject } from '@/api/hubApi';
import { useHub, PageHeader, FilterPills, Spinner, Empty, Modal, Field } from './ui';

type Form = { title: string; startsAt: string; durationMin: number; joinUrl: string; location: string; notes: string; projectId: string; attendeeIds: string[] };

const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

export default function MeetingsBoard() {
  const { user } = useAuth();
  const { h, date, time } = useHub();
  const router = useRouter();
  const sp = useSearchParams();
  const admin = user?.role === 'admin';
  const when = sp.get('when') || 'upcoming';
  const [meetings, setMeetings] = useState<HubMeeting[] | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  const [projects, setProjects] = useState<HubProject[]>([]);
  const [editing, setEditing] = useState<HubMeeting | 'new' | null>(null);
  const [form, setForm] = useState<Form | null>(null);

  const load = useCallback(() => {
    setMeetings(null);
    hub.meetings({ when }).then((r) => setMeetings(r.data.meetings)).catch(() => setMeetings([]));
  }, [when]);
  useEffect(load, [load]);
  useEffect(() => {
    if (!admin) return;
    hub.people().then((r) => setPeople(r.data.people)).catch(() => {});
    hub.projects({ status: 'active' }).then((r) => setProjects(r.data.projects)).catch(() => {});
  }, [admin]);

  const openEdit = (m: HubMeeting | 'new') => {
    setEditing(m);
    const nextHour = new Date(); nextHour.setMinutes(0, 0, 0); nextHour.setHours(nextHour.getHours() + 1);
    setForm(
      m === 'new'
        ? { title: '', startsAt: toLocalInput(nextHour.toISOString()), durationMin: 60, joinUrl: '', location: '', notes: '', projectId: '', attendeeIds: [] }
        : {
            title: m.title, startsAt: toLocalInput(m.startsAt), durationMin: m.durationMin, joinUrl: m.joinUrl ?? '',
            location: m.location ?? '', notes: m.notes ?? '', projectId: m.projectId ?? '',
            attendeeIds: m.attendees.map((a) => a.profile?._id).filter(Boolean) as string[],
          }
    );
  };
  const save = async () => {
    if (!form || !form.title.trim() || !form.startsAt) { toast.error(h('common.required')); return; }
    const body = {
      title: form.title.trim(), startsAt: new Date(form.startsAt).toISOString(), durationMin: Number(form.durationMin) || 60,
      joinUrl: form.joinUrl.trim() || null, location: form.location || null, notes: form.notes || null,
      projectId: form.projectId || null, attendeeIds: form.attendeeIds,
    };
    try {
      if (editing === 'new') await hub.createMeeting(body);
      else if (editing) await hub.updateMeeting(editing._id, body);
      toast.success(h('common.saved'));
      setEditing(null);
      load();
    } catch { toast.error(h('common.error')); }
  };
  const remove = async (m: HubMeeting) => {
    if (!window.confirm(h('common.confirmDelete'))) return;
    try { await hub.deleteMeeting(m._id); load(); } catch { toast.error(h('common.error')); }
  };

  return (
    <div>
      <PageHeader
        title={h('meetings.title')}
        subtitle={h('meetings.subtitle')}
        action={admin && <button className="btn-primary gap-2" onClick={() => openEdit('new')}><Plus size={18} /> {h('meetings.new')}</button>}
      />
      <FilterPills
        value={when}
        onChange={(v) => router.replace(`?when=${v}`)}
        options={[{ value: 'upcoming', label: h('meetings.upcoming') }, { value: 'past', label: h('meetings.past') }]}
      />
      {meetings === null ? <Spinner /> : meetings.length === 0 ? <section className="card"><Empty>{h('meetings.empty')}</Empty></section> : (
        <div className="space-y-3">
          {meetings.map((m) => (
            <article key={m._id} className="card p-5 flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="w-16 text-center shrink-0 rounded-xl bg-hub-accent-soft py-2">
                <p className="text-xs font-bold uppercase text-brand-red">{date(m.startsAt, { month: 'short' })}</p>
                <p className="text-2xl font-extrabold text-white leading-none">{new Date(m.startsAt).getDate()}</p>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-white">{m.title}</h3>
                <p className="text-sm text-brand-gray-muted">
                  {date(m.startsAt, { weekday: 'long' })}, {time(m.startsAt)} · {h('meetings.minutes', { n: m.durationMin })}
                  {m.project?.title && ` · ${m.project.title}`}
                </p>
                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-xs text-brand-gray-muted">
                  {m.location && <span className="inline-flex items-center gap-1"><MapPin size={12} />{m.location}</span>}
                  {m.attendees.length > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <Users size={12} />
                      {m.attendees.map((a) => a.profile?.firstName).filter(Boolean).join(', ')}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {m.joinUrl && when === 'upcoming' && (
                  <a href={m.joinUrl} target="_blank" rel="noopener noreferrer" className="btn-primary gap-2 py-2"><Video size={16} /> {h('dash.join')}</a>
                )}
                {admin && (
                  <>
                    <button onClick={() => openEdit(m)} className="p-2 rounded-lg text-brand-gray-muted hover:text-white hover:bg-white/5" aria-label={h('common.edit')}><Pencil size={16} /></button>
                    <button onClick={() => remove(m)} className="p-2 rounded-lg text-brand-gray-muted hover:text-red-500 hover:bg-red-500/10" aria-label={h('common.delete')}><Trash2 size={16} /></button>
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal open={!!editing && !!form} onClose={() => setEditing(null)} title={editing === 'new' ? h('meetings.new') : h('meetings.editTitle')} wide>
        {form && (
          <div className="space-y-4">
            <Field label={h('meetings.fTitle')}>
              <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={200} autoFocus />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label={h('meetings.fStarts')}>
                <input type="datetime-local" className="input" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} />
              </Field>
              <Field label={h('meetings.fDuration')}>
                <input type="number" min={5} max={600} className="input" value={form.durationMin} onChange={(e) => setForm({ ...form, durationMin: Number(e.target.value) })} />
              </Field>
              <Field label={h('meetings.fJoin')}>
                <input type="url" className="input" value={form.joinUrl} placeholder="https://" onChange={(e) => setForm({ ...form, joinUrl: e.target.value })} />
              </Field>
              <Field label={h('meetings.fLocation')}>
                <input className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} maxLength={200} />
              </Field>
            </div>
            <Field label={h('meetings.fProject')}>
              <select className="input" value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}>
                <option value="">{h('common.none')}</option>
                {projects.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}
              </select>
            </Field>
            <div>
              <span className="label">{h('meetings.fAttendees')}</span>
              <div className="max-h-48 overflow-y-auto border border-hub-line rounded-xl divide-y divide-hub-line">
                {people.map((p) => {
                  const on = form.attendeeIds.includes(p._id);
                  return (
                    <label key={p._id} className="flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-white/[0.03]">
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => setForm({ ...form, attendeeIds: on ? form.attendeeIds.filter((x) => x !== p._id) : [...form.attendeeIds, p._id] })}
                        className="accent-[rgb(var(--c-red))] w-4 h-4"
                      />
                      <span className="text-sm text-white flex-1 truncate">{`${p.firstName} ${p.lastName}`.trim() || p.email}</span>
                      <span className="text-xs text-brand-gray-muted">{h(`roles.${p.role}`)}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            <Field label={h('meetings.fNotes')}>
              <textarea className="input min-h-[70px]" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} maxLength={4000} />
            </Field>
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
