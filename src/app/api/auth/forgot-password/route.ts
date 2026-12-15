import { createServiceClient } from '@/lib/supabase/service';
import { ok, handler } from '@/lib/api';
import { rateLimit, tooMany } from '@/lib/rateLimit';
import { sendPasswordResetEmail } from '@/lib/services/email';

// POST /api/auth/forgot-password — public, rate-limited.
// Creates a Supabase recovery token server-side and emails the link through X7's own
// SMTP (Supabase's default mailer only delivers to project team members). The link goes
// to /auth/callback, which verifies the token and lands on /reset-password signed in.
// Always answers success so it never reveals whether an email has an account.
export const POST = handler(async (req: Request) => {
  const rl = rateLimit(req, 'forgot_password', 5, 15 * 60_000);
  if (!rl.ok) return tooMany(rl.retryAfter);

  const body = await req.json().catch(() => ({}));
  const email = String(body?.email || '').trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return ok();

  const svc = createServiceClient();
  const { data, error } = await svc.auth.admin.generateLink({ type: 'recovery', email });
  if (error || !data?.properties?.hashed_token) return ok(); // unknown email or auth error: say nothing

  const origin = new URL(req.url).origin;
  const resetUrl =
    `${origin}/auth/callback?token_hash=${encodeURIComponent(data.properties.hashed_token)}` +
    `&type=recovery&next=${encodeURIComponent('/reset-password')}`;

  const { data: profile } = await svc.from('profiles').select('first_name').eq('id', data.user.id).maybeSingle();
  try {
    await sendPasswordResetEmail(email, (profile?.first_name as string) || '', resetUrl);
  } catch (e) {
    console.error('[forgot-password] email send failed', e);
  }
  return ok();
});

export const dynamic = 'force-dynamic';
