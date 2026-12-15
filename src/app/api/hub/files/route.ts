import { z } from 'zod';
import { randomUUID } from 'node:crypto';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { ok, fail, zodFail, handler } from '@/lib/api';
import { toCamel } from '@/lib/supabase/map';
import { requireRoles, isStaff, type HubUser } from '@/lib/hub/server';
import { FILE_COLS } from '@/lib/hub/cols';

const BUCKET = 'hub-files';
const MAX_BYTES = 2 * 1024 * 1024 * 1024; // 2 GB (videos, masters)
const KINDS = ['demo', 'video', 'master', 'artwork', 'document', 'other'] as const;

// GET /api/hub/files?kind=&project= — staff see all; others their own files + their projects' files (RLS)
export const GET = handler(async (req: Request) => {
  const auth = await requireRoles('any');
  if (auth.error) return auth.error;
  const sb = createClient();
  const sp = new URL(req.url).searchParams;
  let q = sb.from('hub_files').select(FILE_COLS).order('created_at', { ascending: false }).limit(500);
  if (sp.get('kind')) q = q.eq('kind', sp.get('kind')!);
  if (sp.get('project')) q = q.eq('project_id', sp.get('project')!);
  const { data, error } = await q;
  if (error) return fail(error.message, 500);
  return ok({ files: toCamel(data ?? []) });
});

/** May this user attach a file to `projectId`? Staff: any project. Artist: own projects. Client: none. */
async function canUseProject(user: HubUser, projectId: string | null | undefined): Promise<boolean> {
  if (!projectId) return true;
  if (isStaff(user)) return true;
  if (user.role !== 'artist' || !user.artistId) return false;
  const sb = createClient();
  const { data } = await sb.from('projects').select('artist_id').eq('id', projectId).maybeSingle();
  return !!data && data.artist_id === user.artistId;
}

const signSchema = z.object({
  action: z.literal('sign'),
  fileName: z.string().trim().min(1).max(200),
  size: z.number().int().min(1).max(MAX_BYTES),
  projectId: z.string().uuid().nullable().optional(),
});
const confirmSchema = z.object({
  action: z.literal('confirm'),
  path: z.string().min(1).max(400),
  title: z.string().trim().min(1).max(200),
  kind: z.enum(KINDS),
  size: z.number().int().min(1).max(MAX_BYTES),
  mimeType: z.string().max(120).optional().nullable(),
  projectId: z.string().uuid().nullable().optional(),
  ownerId: z.string().uuid().nullable().optional(), // admin only: file it under someone's account
});

// POST /api/hub/files
//  { action:'sign' }    → a one-time signed upload URL (the browser uploads straight to Storage)
//  { action:'confirm' } → records the uploaded file once it exists in Storage
export const POST = handler(async (req: Request) => {
  const auth = await requireRoles('any');
  if (auth.error) return auth.error;
  const body = await req.json().catch(() => ({}));
  const svc = createServiceClient();

  if (body?.action === 'sign') {
    const parsed = signSchema.safeParse(body);
    if (!parsed.success) return zodFail(parsed.error);
    if (!(await canUseProject(auth.user, parsed.data.projectId))) return fail('Access denied', 403);
    const safe = parsed.data.fileName.normalize('NFKD').replace(/[^\w.\-]+/g, '_').slice(-120);
    const path = `${auth.user.id}/${randomUUID()}-${safe}`;
    const { data, error } = await svc.storage.from(BUCKET).createSignedUploadUrl(path);
    if (error || !data) return fail('Could not prepare the upload', 500);
    return ok({ path, token: data.token, signedUrl: data.signedUrl });
  }

  const parsed = confirmSchema.safeParse(body);
  if (!parsed.success) return zodFail(parsed.error);
  const b = parsed.data;
  // The path must be one this user was issued (prefixed by their id).
  if (!b.path.startsWith(`${auth.user.id}/`)) return fail('Access denied', 403);
  if (!(await canUseProject(auth.user, b.projectId))) return fail('Access denied', 403);
  const folder = b.path.slice(0, b.path.lastIndexOf('/'));
  const name = b.path.slice(b.path.lastIndexOf('/') + 1);
  const { data: listed } = await svc.storage.from(BUCKET).list(folder, { search: name, limit: 1 });
  if (!listed?.some((o) => o.name === name)) return fail('Upload not found', 400);

  const ownerId = auth.user.role === 'admin' && b.ownerId ? b.ownerId : auth.user.id;
  const { data, error } = await svc
    .from('hub_files')
    .insert({
      title: b.title,
      kind: b.kind,
      storage_path: b.path,
      mime_type: b.mimeType || null,
      file_size: b.size,
      project_id: b.projectId || null,
      owner_id: ownerId,
      uploaded_by: auth.user.id,
    })
    .select(FILE_COLS)
    .single();
  if (error) return fail(error.message, 500);
  return ok({ file: toCamel(data) }, 201);
});

export const dynamic = 'force-dynamic';
