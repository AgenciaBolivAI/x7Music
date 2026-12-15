import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { ok, fail, handler } from '@/lib/api';
import { requireRoles } from '@/lib/hub/server';

const BUCKET = 'hub-files';

// GET /api/hub/files/:id — authorised download. The row is read with the session
// client, so RLS decides access; then a 60-second signed URL is issued.
export const GET = handler(async (_req: Request, { params }: { params: { id: string } }) => {
  const auth = await requireRoles('any');
  if (auth.error) return auth.error;
  const sb = createClient();
  const { data: file } = await sb.from('hub_files').select('storage_path, title').eq('id', params.id).maybeSingle();
  if (!file) return fail('File not found', 404);
  const svc = createServiceClient();
  const { data, error } = await svc.storage.from(BUCKET).createSignedUrl(file.storage_path as string, 60, { download: true });
  if (error || !data) return fail('File unavailable', 500);
  return NextResponse.redirect(data.signedUrl, 302);
});

// DELETE /api/hub/files/:id — admin, or the person who uploaded it
export const DELETE = handler(async (_req: Request, { params }: { params: { id: string } }) => {
  const auth = await requireRoles('any');
  if (auth.error) return auth.error;
  const sb = createClient();
  const { data: file } = await sb.from('hub_files').select('storage_path, uploaded_by').eq('id', params.id).maybeSingle();
  if (!file) return fail('File not found', 404);
  if (auth.user.role !== 'admin' && file.uploaded_by !== auth.user.id) return fail('Access denied', 403);
  const svc = createServiceClient();
  await svc.storage.from(BUCKET).remove([file.storage_path as string]);
  const { error } = await svc.from('hub_files').delete().eq('id', params.id);
  if (error) return fail(error.message, 500);
  return ok();
});

export const dynamic = 'force-dynamic';
