import { createServiceClient } from '@/lib/supabase/service';
import { ok, fail, handler } from '@/lib/api';
import { requireRoles } from '@/lib/hub/server';

// GET /api/hub/contracts — agreements the signed-in person is a signer on (matched by their
// verified account email). Agreements are admin-only under RLS, so this reads with the service
// client and returns ONLY the caller's own signer slot (their token = their signing link).
export const GET = handler(async () => {
  const auth = await requireRoles('any');
  if (auth.error) return auth.error;
  if (!auth.user.email) return ok({ contracts: [] });
  const svc = createServiceClient();
  const { data, error } = await svc
    .from('agreement_signers')
    .select('id, token, status, signed_at, role, agreement:agreements(id, title, type, status, created_at)')
    .ilike('email', auth.user.email)
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) return fail(error.message, 500);

  const contracts = (data ?? [])
    .map((s) => {
      const a = s.agreement as unknown as { id: string; title: string; type: string; status: string; created_at: string } | null;
      if (!a || a.status === 'draft' || a.status === 'voided') return null;
      return {
        _id: s.id,
        agreementId: a.id,
        title: a.title,
        type: a.type,
        agreementStatus: a.status,
        myStatus: s.status,
        myRole: s.role,
        signedAt: s.signed_at,
        createdAt: a.created_at,
        signUrl: `/sign/${s.token}`,
        pdfUrl: `/api/sign/${s.token}/pdf`,
      };
    })
    .filter(Boolean);
  return ok({ contracts });
});

export const dynamic = 'force-dynamic';
