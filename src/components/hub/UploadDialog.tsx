'use client';

import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { UploadCloud } from 'lucide-react';
import { hub, type HubFile, type HubProject } from '@/api/hubApi';
import { useHub, Modal, Field } from './ui';

const KINDS: HubFile['kind'][] = ['demo', 'video', 'master', 'artwork', 'document', 'other'];

/** Upload straight to private Storage via a one-time signed URL, then record it. */
export default function UploadDialog({
  open, onClose, onDone, defaultKind = 'other', projects = [], defaultProjectId,
}: {
  open: boolean;
  onClose: () => void;
  onDone?: (f: HubFile) => void;
  defaultKind?: HubFile['kind'];
  projects?: HubProject[];
  defaultProjectId?: string;
}) {
  const { h } = useHub();
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<HubFile['kind']>(defaultKind);
  const [projectId, setProjectId] = useState(defaultProjectId ?? '');
  const [pct, setPct] = useState<number | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setFile(null); setTitle(''); setKind(defaultKind); setProjectId(defaultProjectId ?? ''); setPct(null);
    }
  }, [open, defaultKind, defaultProjectId]);

  const pick = (f: File | null) => {
    setFile(f);
    if (f && !title) setTitle(f.name.replace(/\.[^.]+$/, ''));
  };

  const submit = async () => {
    if (!file || !title.trim()) { toast.error(h('common.required')); return; }
    try {
      setPct(0);
      const { data: signed } = await hub.signUpload({ fileName: file.name, size: file.size, projectId: projectId || null });
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('PUT', signed.signedUrl);
        xhr.setRequestHeader('x-upsert', 'false');
        xhr.upload.onprogress = (e) => e.lengthComputable && setPct(Math.round((e.loaded / e.total) * 100));
        xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(String(xhr.status))));
        xhr.onerror = () => reject(new Error('network'));
        const fd = new FormData();
        fd.append('cacheControl', '3600');
        fd.append('', file);
        xhr.send(fd);
      });
      const { data } = await hub.confirmUpload({
        path: signed.path, title: title.trim(), kind, size: file.size, mimeType: file.type || null, projectId: projectId || null,
      });
      toast.success(h('files.done'));
      onDone?.(data.file);
      onClose();
    } catch {
      toast.error(h('common.error'));
      setPct(null);
    }
  };

  const busy = pct !== null;
  return (
    <Modal open={open} onClose={busy ? () => {} : onClose} title={h('upload.title', { kind: h(`status.file.${kind}`).toLowerCase() })}>
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files?.[0] ?? null); }}
          className="w-full border-2 border-dashed border-hub-line rounded-2xl p-6 text-center hover:border-brand-red/50 transition-colors"
        >
          <UploadCloud className="mx-auto text-brand-red mb-2" size={28} />
          <span className="block text-sm font-semibold text-white break-all">{file ? file.name : h('upload.drop')}</span>
          <span className="block text-xs text-brand-gray-muted mt-1">{h('upload.max')}</span>
        </button>
        <input ref={input} type="file" className="hidden" onChange={(e) => pick(e.target.files?.[0] ?? null)} />
        <Field label={h('files.fTitle')}>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label={h('files.fKind')}>
            <select className="input" value={kind} onChange={(e) => setKind(e.target.value as HubFile['kind'])}>
              {KINDS.map((k) => <option key={k} value={k}>{h(`status.file.${k}`)}</option>)}
            </select>
          </Field>
          {projects.length > 0 && (
            <Field label={h('files.fProject')}>
              <select className="input" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
                <option value="">{h('common.none')}</option>
                {projects.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}
              </select>
            </Field>
          )}
        </div>
        {busy && (
          <div>
            <div className="h-2 rounded-full bg-brand-gray-light overflow-hidden">
              <div className="h-full bg-brand-red transition-all" style={{ width: `${pct}%` }} />
            </div>
            <p className="text-xs text-brand-gray-muted mt-1">{h('files.uploading', { pct: pct ?? 0 })}</p>
          </div>
        )}
        <div className="flex justify-end gap-2 pt-1">
          <button className="btn-ghost" onClick={onClose} disabled={busy}>{h('common.cancel')}</button>
          <button className="btn-primary" onClick={submit} disabled={busy || !file}>{h('common.upload')}</button>
        </div>
      </div>
    </Modal>
  );
}
