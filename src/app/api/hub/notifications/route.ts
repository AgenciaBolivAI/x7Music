import { createClient } from '@/lib/supabase/server';
import { ok, handler } from '@/lib/api';
import { requireRoles, isoDay } from '@/lib/hub/server';

interface Note {
  id: string;
  kind: 'message' | 'request' | 'task' | 'quote' | 'meeting' | 'contract';
  title: string;
  at: string;
  link: string;
}

// GET /api/hub/notifications — what needs the caller's attention now (computed, role-scoped).
export const GET = handler(async () => {
  const auth = await requireRoles('any');
  if (auth.error) return auth.error;
  const u = auth.user;
  const sb = createClient();
  const today = isoDay(new Date());
  const admin = u.role === 'admin';
  const notes: Note[] = [];

  // Tasks due today or overdue
  {
    let q = sb.from('tasks').select('id, title, due_date').eq('status', 'open').lte('due_date', today).order('due_date').limit(20);
    if (!admin) q = q.eq('assignee_id', u.id);
    const { data } = await q;
    for (const t of data ?? []) {
      notes.push({ id: `task-${t.id}`, kind: 'task', title: t.title, at: t.due_date, link: admin ? '/admin/tasks?status=open' : '/portal/tasks' });
    }
  }
  // Meetings in the next 24h
  {
    const now = new Date();
    const { data } = await sb
      .from('meetings')
      .select('id, title, starts_at')
      .gte('starts_at', now.toISOString())
      .lte('starts_at', new Date(now.getTime() + 86_400_000).toISOString())
      .limit(10);
    for (const m of data ?? []) notes.push({ id: `meeting-${m.id}`, kind: 'meeting', title: m.title, at: m.starts_at, link: admin ? '/admin/meetings' : '/portal/meetings' });
  }

  if (admin) {
    const [{ data: msgs }, { data: reqs }] = await Promise.all([
      sb.from('messages').select('id, subject, sender_name, created_at').eq('status', 'unread').order('created_at', { ascending: false }).limit(10),
      sb.from('booking_requests').select('id, number, event_name, created_at').eq('status', 'review').order('created_at', { ascending: false }).limit(10),
    ]);
    for (const m of msgs ?? []) notes.push({ id: `msg-${m.id}`, kind: 'message', title: `${m.sender_name}: ${m.subject}`, at: m.created_at, link: '/admin/inbox' });
    for (const r of reqs ?? []) notes.push({ id: `req-${r.id}`, kind: 'request', title: `#BK-${r.number} · ${r.event_name}`, at: r.created_at, link: '/admin/booking-requests?status=review' });
  } else {
    const { data: quotes } = await sb
      .from('booking_requests')
      .select('id, number, event_name, quoted_at')
      .eq('client_id', u.id)
      .eq('status', 'quoted')
      .limit(10);
    for (const q of quotes ?? []) notes.push({ id: `quote-${q.id}`, kind: 'quote', title: `#BK-${q.number} · ${q.event_name}`, at: q.quoted_at ?? '', link: '/portal/quotes' });
  }

  notes.sort((a, b) => (b.at || '').localeCompare(a.at || ''));
  return ok({ notifications: notes, count: notes.length });
});

export const dynamic = 'force-dynamic';
