// Column projections shared by the hub API routes.
export const TASK_COLS =
  'id, title, description, category, due_date, status, assignee_id, project_id, completed_at, created_at, ' +
  'assignee:profiles!tasks_assignee_id_fkey(first_name,last_name), project:projects(title)';

export const PROJECT_COLS =
  'id, title, kind, status, release_date, cover_url, notes, artist_id, created_at, ' +
  'artist:artists(name,image_url), deliverables:project_deliverables(id,title,done,done_at,sort_order)';

export const MEETING_COLS =
  'id, title, starts_at, duration_min, join_url, location, notes, project_id, created_at, ' +
  'project:projects(title), attendees:meeting_attendees(profile:profiles(id,first_name,last_name))';

export const REQUEST_COLS =
  'id, number, client_id, artist_id, event_name, event_date, city, venue, details, status, quote_amount, ' +
  'quote_notes, quoted_at, responded_at, created_at, artist:artists(name), client:profiles!booking_requests_client_id_fkey(first_name,last_name,email,company)';

export const FILE_COLS =
  'id, title, kind, mime_type, file_size, project_id, owner_id, uploaded_by, created_at, ' +
  'project:projects(title), owner:profiles!hub_files_owner_id_fkey(first_name,last_name)';
