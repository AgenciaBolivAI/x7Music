import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { ok, handler } from '@/lib/api';
import { requireRoles, isStaff } from '@/lib/hub/server';

interface CalItem {
  id: string;
  type: 'task' | 'meeting' | 'release' | 'booking' | 'gig' | 'event';
  title: string;
  date: string;      // ISO date or datetime
  allDay: boolean;
  link: string;
}

const day = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

// GET /api/hub/calendar?from=YYYY-MM-DD&to=YYYY-MM-DD
// One merged agenda, scoped to the caller's role.
export const GET = handler(async (req: Request) => {
  const auth = await requireRoles('any');
  if (auth.error) return auth.error;
  const u = auth.user;
  const sp = new URL(req.url).searchParams;
  const now = new Date();
  const from = day(sp.get('from') ?? '') ? sp.get('from')! : new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
  const to = day(sp.get('to') ?? '') ? sp.get('to')! : new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10);
  const fromTs = `${from}T00:00:00Z`;
  const toTs = `${to}T23:59:59Z`;
  const sb = createClient();
  const admin = u.role === 'admin';
  const base = admin ? '/admin' : '/portal';
  const items: CalItem[] = [];

  // Tasks due (admin: all open; others: assigned to me — RLS + filter)
  {
    let q = sb.from('tasks').select('id, title, due_date').eq('status', 'open').gte('due_date', from).lte('due_date', to);
    if (!admin) q = q.eq('assignee_id', u.id);
    const { data } = await q;
    for (const t of data ?? []) items.push({ id: `task-${t.id}`, type: 'task', title: t.title, date: t.due_date, allDay: true, link: `${base}/tasks` });
  }
  // Meetings (admin all; others the ones they attend — RLS)
  {
    const { data } = await sb.from('meetings').select('id, title, starts_at').gte('starts_at', fromTs).lte('starts_at', toTs);
    for (const m of data ?? []) items.push({ id: `meeting-${m.id}`, type: 'meeting', title: m.title, date: m.starts_at, allDay: false, link: admin ? '/admin/meetings' : '/portal/meetings' });
  }
  // Release dates of projects (staff all; artist own — RLS)
  if (isStaff(u) || u.role === 'artist') {
    const { data } = await sb.from('projects').select('id, title, release_date').gte('release_date', from).lte('release_date', to);
    for (const p of data ?? []) items.push({ id: `release-${p.id}`, type: 'release', title: p.title, date: p.release_date, allDay: true, link: `${base}/projects` });
  }
  // Consultation bookings (admin all; client own — RLS)
  if (admin || u.role === 'client') {
    const { data } = await sb
      .from('bookings')
      .select('id, scheduled_at, status, service:services(title)')
      .neq('status', 'cancelled')
      .gte('scheduled_at', fromTs)
      .lte('scheduled_at', toTs);
    for (const b of data ?? []) {
      const svcTitle = (b.service as unknown as { title?: string } | null)?.title ?? 'Session';
      items.push({ id: `booking-${b.id}`, type: 'booking', title: svcTitle, date: b.scheduled_at, allDay: false, link: admin ? '/admin/bookings' : '/portal/bookings' });
    }
  }
  // Artist bookings for events (gigs): admin all, client own (RLS); artist: accepted gigs for their roster entry.
  if (admin || u.role === 'client') {
    const { data } = await sb.from('booking_requests').select('id, event_name, event_date, status').in('status', ['review', 'quoted', 'accepted']).gte('event_date', from).lte('event_date', to);
    for (const r of data ?? []) items.push({ id: `gig-${r.id}`, type: 'gig', title: r.event_name, date: r.event_date, allDay: true, link: admin ? '/admin/booking-requests' : '/portal/requests' });
  } else if (u.role === 'artist' && u.artistId) {
    // Artists can't read booking_requests under RLS; expose only accepted gigs for their own roster entry.
    const svc = createServiceClient();
    const { data } = await svc.from('booking_requests').select('id, event_name, event_date').eq('artist_id', u.artistId).eq('status', 'accepted').gte('event_date', from).lte('event_date', to);
    for (const r of data ?? []) items.push({ id: `gig-${r.id}`, type: 'gig', title: r.event_name, date: r.event_date, allDay: true, link: '/portal/calendar' });
  }
  // Public X7 events (everyone)
  {
    const { data } = await sb.from('events').select('id, title, date').gte('date', fromTs).lte('date', toTs);
    for (const e of data ?? []) items.push({ id: `event-${e.id}`, type: 'event', title: e.title, date: e.date, allDay: false, link: admin ? '/admin/events' : '/events' });
  }

  items.sort((a, b) => a.date.localeCompare(b.date));
  return ok({ from, to, items });
});

export const dynamic = 'force-dynamic';
