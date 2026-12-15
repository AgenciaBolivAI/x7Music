'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { Download, Trash2, Upload, FileAudio, FileVideo, FileImage, FileText, File as FileIcon } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { hub, type HubFile, type HubProject } from '@/api/hubApi';
import { useHub, PageHeader, FilterPills, Spinner, Empty } from './ui';
import UploadDialog from './UploadDialog';

const ICON: Record<HubFile['kind'], typeof FileIcon> = {
  demo: FileAudio, master: FileAudio, video: FileVideo, artwork: FileImage, document: FileText, other: FileIcon,
};
const size = (b?: number | null) =>
  !b ? '' : b > 1e9 ? `${(b / 1e9).toFixed(1)} GB` : b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`;

export default function FilesBoard() {
  const { user } = useAuth();
  const { h, date } = useHub();
  const router = useRouter();
  const sp = useSearchParams();
  const kind = sp.get('kind') || 'all';
  const project = sp.get('project') || undefined;
  const [files, setFiles] = useState<HubFile[] | null>(null);
  const [projects, setProjects] = useState<HubProject[]>([]);
  const [open, setOpen] = useState(false);
  const canProjects = user?.role !== 'client';

  const load = useCallback(() => {
    setFiles(null);
    hub.files({ kind: kind === 'all' ? undefined : kind, project }).then((r) => setFiles(r.data.files)).catch(() => setFiles([]));
  }, [kind, project]);
  useEffect(load, [load]);
  useEffect(() => {
    if (canProjects) hub.projects().then((r) => setProjects(r.data.projects)).catch(() => {});
  }, [canProjects]);

  const remove = async (f: HubFile) => {
    if (!window.confirm(h('common.confirmDelete'))) return;
    try { await hub.deleteFile(f._id); load(); } catch { toast.error(h('common.error')); }
  };
  const projectTitle = project ? projects.find((p) => p._id === project)?.title : undefined;

  return (
    <div>
      <PageHeader
        title={projectTitle ? `${h('files.title')} · ${projectTitle}` : h('files.title')}
        subtitle={h('files.subtitle')}
        action={<button className="btn-primary gap-2" onClick={() => setOpen(true)}><Upload size={18} /> {h('files.upload')}</button>}
      />
      <FilterPills
        value={kind}
        onChange={(v) => router.replace(`?kind=${v}${project ? `&project=${project}` : ''}`)}
        options={[{ value: 'all', label: h('common.all') }, ...(['demo', 'video', 'master', 'artwork', 'document', 'other'] as const).map((k) => ({ value: k, label: h(`status.file.${k}`) }))]}
      />
      <section className="card px-5 py-1">
        {files === null ? <Spinner /> : files.length === 0 ? <Empty>{h('files.empty')}</Empty> : (
          <ul className="divide-y divide-hub-line">
            {files.map((f) => {
              const Icon = ICON[f.kind] ?? FileIcon;
              const mine = f.uploadedBy === user?.id || user?.role === 'admin';
              return (
                <li key={f._id} className="flex items-center gap-4 py-3">
                  <div className="w-10 h-10 rounded-xl bg-hub-accent-soft text-brand-red flex items-center justify-center shrink-0"><Icon size={20} /></div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-white truncate">{f.title}</p>
                    <p className="text-xs text-brand-gray-muted truncate">
                      {h(`status.file.${f.kind}`)} · {size(f.fileSize)} · {date(f.createdAt)}
                      {f.project?.title && ` · ${f.project.title}`}
                      {f.owner && ` · ${`${f.owner.firstName ?? ''} ${f.owner.lastName ?? ''}`.trim()}`}
                    </p>
                  </div>
                  <a href={hub.fileUrl(f._id)} className="p-2 rounded-lg text-brand-gray-muted hover:text-brand-red hover:bg-white/5" aria-label={h('common.download')}><Download size={18} /></a>
                  {mine && <button onClick={() => remove(f)} className="p-2 rounded-lg text-brand-gray-muted hover:text-red-500 hover:bg-red-500/10" aria-label={h('common.delete')}><Trash2 size={18} /></button>}
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <UploadDialog
        open={open}
        onClose={() => setOpen(false)}
        onDone={load}
        projects={projects}
        defaultProjectId={project}
        defaultKind={user?.role === 'artist' ? 'demo' : user?.role === 'team' ? 'video' : user?.role === 'client' ? 'document' : 'other'}
      />
    </div>
  );
}
