-- X7 HUB — music operations platform (admin + artist/team/client portals).
-- Adds: artist/team roles, tasks, projects + deliverables, meetings, booking
-- requests + quotes, hub files (private Supabase Storage), activity log.
-- Idempotent: safe to re-run.

-- ── Roles ────────────────────────────────────────────────────────────────────
alter type user_role add value if not exists 'artist';
alter type user_role add value if not exists 'team';

-- An artist login is linked to its roster entry; team members carry a department.
alter table public.profiles add column if not exists artist_id  uuid references public.artists(id) on delete set null;
alter table public.profiles add column if not exists department text;

-- Role helpers (security definer: read profiles regardless of RLS). Compare as
-- text so they work in the same transaction the enum values were added in.
create or replace function public.my_role() returns text
  language sql security definer stable set search_path = public as $$
  select p.role::text from public.profiles p where p.id = auth.uid() and p.is_active;
$$;
create or replace function public.is_staff() returns boolean
  language sql security definer stable set search_path = public as $$
  select coalesce(public.my_role() in ('admin', 'team'), false);
$$;
create or replace function public.my_artist_id() returns uuid
  language sql security definer stable set search_path = public as $$
  select p.artist_id from public.profiles p where p.id = auth.uid() and p.is_active;
$$;

-- A user may never change their own role, active flag, artist link or department.
create or replace function public.protect_profile_privileged() returns trigger language plpgsql as $$
begin
  if not (public.is_admin() or current_user in ('service_role', 'supabase_admin', 'postgres')) then
    new.role       := old.role;
    new.is_active  := old.is_active;
    new.artist_id  := old.artist_id;
    new.department := old.department;
  end if;
  return new;
end; $$;

-- Team members can see the team directory (names/emails of staff only).
drop policy if exists profiles_select_staff_directory on public.profiles;
create policy profiles_select_staff_directory on public.profiles
  for select to authenticated using (public.is_staff() and role::text in ('admin', 'team'));

-- ── Projects (releases in production) ────────────────────────────────────────
do $$ begin
  create type project_status as enum ('planning', 'production', 'release', 'released', 'archived');
exception when duplicate_object then null; end $$;

create table if not exists public.projects (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  kind         release_type not null default 'single',
  artist_id    uuid references public.artists(id) on delete set null,
  status       project_status not null default 'planning',
  release_date date,
  cover_url    text,
  notes        text,
  created_by   uuid references public.profiles(id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists projects_artist_idx on public.projects (artist_id);
drop trigger if exists trg_projects_updated on public.projects;
create trigger trg_projects_updated before update on public.projects for each row execute function public.set_updated_at();

create table if not exists public.project_deliverables (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects(id) on delete cascade,
  title       text not null,
  done        boolean not null default false,
  done_at     timestamptz,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now()
);
create index if not exists deliverables_project_idx on public.project_deliverables (project_id);

-- ── Tasks ────────────────────────────────────────────────────────────────────
do $$ begin
  create type task_status as enum ('open', 'done');
exception when duplicate_object then null; end $$;

create table if not exists public.tasks (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  description  text,
  category     text,                      -- free label: Video, Mkt, Ops, Booking…
  due_date     date,
  status       task_status not null default 'open',
  assignee_id  uuid references public.profiles(id) on delete set null,
  project_id   uuid references public.projects(id) on delete set null,
  completed_at timestamptz,
  created_by   uuid references public.profiles(id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists tasks_assignee_idx on public.tasks (assignee_id);
create index if not exists tasks_due_idx on public.tasks (due_date);
drop trigger if exists trg_tasks_updated on public.tasks;
create trigger trg_tasks_updated before update on public.tasks for each row execute function public.set_updated_at();

-- ── Meetings ─────────────────────────────────────────────────────────────────
create table if not exists public.meetings (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  starts_at    timestamptz not null,
  duration_min integer not null default 60,
  join_url     text,
  location     text,
  notes        text,
  project_id   uuid references public.projects(id) on delete set null,
  created_by   uuid references public.profiles(id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists meetings_starts_idx on public.meetings (starts_at);
drop trigger if exists trg_meetings_updated on public.meetings;
create trigger trg_meetings_updated before update on public.meetings for each row execute function public.set_updated_at();

create table if not exists public.meeting_attendees (
  meeting_id uuid not null references public.meetings(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  primary key (meeting_id, profile_id)
);

-- ── Booking requests (artist bookings for events) + quotes ───────────────────
do $$ begin
  create type booking_request_status as enum ('review', 'quoted', 'accepted', 'declined', 'cancelled');
exception when duplicate_object then null; end $$;

create sequence if not exists public.booking_request_number_seq start 1001;

create table if not exists public.booking_requests (
  id            uuid primary key default gen_random_uuid(),
  number        integer not null unique default nextval('public.booking_request_number_seq'),
  client_id     uuid not null references public.profiles(id) on delete cascade,
  artist_id     uuid references public.artists(id) on delete set null,
  event_name    text not null,
  event_date    date not null,
  city          text,
  venue         text,
  details       text,
  status        booking_request_status not null default 'review',
  quote_amount  integer,                 -- cents
  quote_notes   text,
  quoted_at     timestamptz,
  responded_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists booking_requests_client_idx on public.booking_requests (client_id);
drop trigger if exists trg_booking_requests_updated on public.booking_requests;
create trigger trg_booking_requests_updated before update on public.booking_requests for each row execute function public.set_updated_at();

-- ── Hub files (demos, videos, masters, artwork) — private Storage bucket ─────
create table if not exists public.hub_files (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  kind         text not null default 'other' check (kind in ('demo', 'video', 'master', 'artwork', 'document', 'other')),
  storage_path text not null unique,
  mime_type    text,
  file_size    bigint,
  project_id   uuid references public.projects(id) on delete set null,
  owner_id     uuid references public.profiles(id) on delete set null, -- the person the file belongs to
  uploaded_by  uuid references public.profiles(id) on delete set null,
  created_at   timestamptz not null default now()
);
create index if not exists hub_files_owner_idx on public.hub_files (owner_id);
create index if not exists hub_files_project_idx on public.hub_files (project_id);

insert into storage.buckets (id, name, public)
values ('hub-files', 'hub-files', false)
on conflict (id) do nothing;

-- ── Activity log (admin feed) ────────────────────────────────────────────────
create table if not exists public.activity_log (
  id         uuid primary key default gen_random_uuid(),
  kind       text not null,     -- song | contract | booking | split | project | file | task | invoice
  message    text not null,
  link       text,
  actor_id   uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists activity_created_idx on public.activity_log (created_at desc);

create or replace function public.log_activity() returns trigger
  language plpgsql security definer set search_path = public as $$
declare
  k text; msg text; lnk text;
begin
  if tg_table_name = 'catalog_entries' and tg_op = 'INSERT' then
    k := 'song'; msg := 'Se registró la canción "' || new.title || '"'; lnk := '/admin/catalog';
  elsif tg_table_name = 'agreements' and tg_op = 'INSERT' then
    k := 'contract'; msg := 'Se creó el contrato "' || new.title || '"'; lnk := '/admin/agreements';
  elsif tg_table_name = 'booking_requests' and tg_op = 'INSERT' then
    k := 'booking'; msg := 'Nueva solicitud de booking (' || new.event_name || ')'; lnk := '/admin/booking-requests?status=review';
  elsif tg_table_name = 'booking_requests' and tg_op = 'UPDATE' and new.status is distinct from old.status then
    k := 'booking'; msg := 'Solicitud #BK-' || new.number || ': ' || new.status::text; lnk := '/admin/booking-requests';
  elsif tg_table_name = 'split_sheets' then
    k := 'split'; msg := 'Se actualizó el split de "' || new.song_title || '"'; lnk := '/admin/split-sheets';
  elsif tg_table_name = 'projects' and tg_op = 'INSERT' then
    k := 'project'; msg := 'Nuevo proyecto "' || new.title || '"'; lnk := '/admin/projects';
  elsif tg_table_name = 'hub_files' and tg_op = 'INSERT' then
    k := 'file'; msg := 'Se subió "' || new.title || '"'; lnk := '/admin/files';
  elsif tg_table_name = 'tasks' and tg_op = 'UPDATE' and new.status = 'done' and old.status <> 'done' then
    k := 'task'; msg := 'Tarea completada: ' || new.title; lnk := '/admin/tasks?status=done';
  elsif tg_table_name = 'invoices' and tg_op = 'UPDATE' and new.status = 'paid' and old.status <> 'paid' then
    k := 'invoice'; msg := 'Pago recibido: factura ' || new.invoice_number; lnk := '/admin/finances?status=paid';
  else
    return new;
  end if;
  insert into public.activity_log (kind, message, link, actor_id) values (k, msg, lnk, auth.uid());
  return new;
end; $$;

drop trigger if exists trg_act_catalog on public.catalog_entries;
create trigger trg_act_catalog after insert on public.catalog_entries for each row execute function public.log_activity();
drop trigger if exists trg_act_agreements on public.agreements;
create trigger trg_act_agreements after insert on public.agreements for each row execute function public.log_activity();
drop trigger if exists trg_act_booking_requests on public.booking_requests;
create trigger trg_act_booking_requests after insert or update on public.booking_requests for each row execute function public.log_activity();
drop trigger if exists trg_act_splits on public.split_sheets;
create trigger trg_act_splits after insert or update on public.split_sheets for each row execute function public.log_activity();
drop trigger if exists trg_act_projects on public.projects;
create trigger trg_act_projects after insert on public.projects for each row execute function public.log_activity();
drop trigger if exists trg_act_files on public.hub_files;
create trigger trg_act_files after insert on public.hub_files for each row execute function public.log_activity();
drop trigger if exists trg_act_tasks on public.tasks;
create trigger trg_act_tasks after update on public.tasks for each row execute function public.log_activity();
drop trigger if exists trg_act_invoices on public.invoices;
create trigger trg_act_invoices after update on public.invoices for each row execute function public.log_activity();

-- ── RLS ──────────────────────────────────────────────────────────────────────
alter table public.projects             enable row level security;
alter table public.project_deliverables enable row level security;
alter table public.tasks                enable row level security;
alter table public.meetings             enable row level security;
alter table public.meeting_attendees    enable row level security;
alter table public.booking_requests     enable row level security;
alter table public.hub_files            enable row level security;
alter table public.activity_log         enable row level security;

-- projects: staff read all, admin writes; an artist reads their own.
drop policy if exists projects_read on public.projects;
create policy projects_read on public.projects for select to authenticated
  using (public.is_staff() or (artist_id is not null and artist_id = public.my_artist_id()));
drop policy if exists projects_admin_write on public.projects;
create policy projects_admin_write on public.projects for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- deliverables: readable with their project; staff tick them off; admin manages.
drop policy if exists deliverables_read on public.project_deliverables;
create policy deliverables_read on public.project_deliverables for select to authenticated
  using (exists (select 1 from public.projects p where p.id = project_id));
drop policy if exists deliverables_staff_update on public.project_deliverables;
create policy deliverables_staff_update on public.project_deliverables for update to authenticated
  using (public.is_staff()) with check (public.is_staff());
drop policy if exists deliverables_admin_write on public.project_deliverables;
create policy deliverables_admin_write on public.project_deliverables for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- tasks: admin all; assignee reads + updates their own (API limits to status).
drop policy if exists tasks_read on public.tasks;
create policy tasks_read on public.tasks for select to authenticated
  using (public.is_admin() or assignee_id = auth.uid());
drop policy if exists tasks_assignee_update on public.tasks;
create policy tasks_assignee_update on public.tasks for update to authenticated
  using (assignee_id = auth.uid()) with check (assignee_id = auth.uid());
drop policy if exists tasks_admin_write on public.tasks;
create policy tasks_admin_write on public.tasks for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- meetings: admin all; attendees read.
drop policy if exists meetings_read on public.meetings;
create policy meetings_read on public.meetings for select to authenticated
  using (public.is_admin() or exists (select 1 from public.meeting_attendees a where a.meeting_id = id and a.profile_id = auth.uid()));
drop policy if exists meetings_admin_write on public.meetings;
create policy meetings_admin_write on public.meetings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists attendees_read on public.meeting_attendees;
create policy attendees_read on public.meeting_attendees for select to authenticated
  using (public.is_admin() or profile_id = auth.uid());
drop policy if exists attendees_admin_write on public.meeting_attendees;
create policy attendees_admin_write on public.meeting_attendees for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- booking requests: client creates/reads own; admin all (client accept/decline via API + service role).
drop policy if exists booking_requests_read on public.booking_requests;
create policy booking_requests_read on public.booking_requests for select to authenticated
  using (public.is_admin() or client_id = auth.uid());
drop policy if exists booking_requests_insert on public.booking_requests;
create policy booking_requests_insert on public.booking_requests for insert to authenticated
  with check (client_id = auth.uid() and status = 'review' and quote_amount is null);
drop policy if exists booking_requests_admin_write on public.booking_requests;
create policy booking_requests_admin_write on public.booking_requests for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- hub files: metadata readable by owner, staff, or the artist of the project. Writes via API (service role).
drop policy if exists hub_files_read on public.hub_files;
create policy hub_files_read on public.hub_files for select to authenticated
  using (public.is_staff() or owner_id = auth.uid()
         or (project_id is not null and exists (select 1 from public.projects p where p.id = project_id and p.artist_id = public.my_artist_id())));
drop policy if exists hub_files_admin_write on public.hub_files;
create policy hub_files_admin_write on public.hub_files for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- activity: admin only.
drop policy if exists activity_admin on public.activity_log;
create policy activity_admin on public.activity_log for select to authenticated using (public.is_admin());
