import api from './axiosInstance';

export type TaskStatus = 'open' | 'done';
export interface HubTask {
  _id: string;
  title: string;
  description?: string | null;
  category?: string | null;
  dueDate?: string | null;
  status: TaskStatus;
  assigneeId?: string | null;
  projectId?: string | null;
  completedAt?: string | null;
  createdAt: string;
  assignee?: { firstName?: string; lastName?: string } | null;
  project?: { title?: string } | null;
}

export type ProjectStatus = 'planning' | 'production' | 'release' | 'released' | 'archived';
export interface Deliverable { _id: string; title: string; done: boolean; doneAt?: string | null; order: number }
export interface HubProject {
  _id: string;
  title: string;
  kind: 'single' | 'ep' | 'album';
  status: ProjectStatus;
  releaseDate?: string | null;
  coverUrl?: string | null;
  notes?: string | null;
  artistId?: string | null;
  createdAt: string;
  artist?: { name?: string; imageUrl?: string | null } | null;
  deliverables: Deliverable[];
}

export interface HubMeeting {
  _id: string;
  title: string;
  startsAt: string;
  durationMin: number;
  joinUrl?: string | null;
  location?: string | null;
  notes?: string | null;
  projectId?: string | null;
  project?: { title?: string } | null;
  attendees: { profile: { _id: string; firstName?: string; lastName?: string } | null }[];
}

export type RequestStatus = 'review' | 'quoted' | 'accepted' | 'declined' | 'cancelled';
export interface BookingRequest {
  _id: string;
  number: number;
  clientId: string;
  artistId?: string | null;
  eventName: string;
  eventDate: string;
  city?: string | null;
  venue?: string | null;
  details?: string | null;
  status: RequestStatus;
  quoteAmount?: number | null;
  quoteNotes?: string | null;
  quotedAt?: string | null;
  respondedAt?: string | null;
  createdAt: string;
  artist?: { name?: string } | null;
  client?: { firstName?: string; lastName?: string; email?: string; company?: string } | null;
}

export interface Invoice {
  _id: string;
  invoiceNumber: string;
  clientId: string;
  lineItems: { description: string; quantity: number; unitPrice: number; total: number }[];
  subtotal: number;
  tax: number;
  total: number;
  status: 'draft' | 'sent' | 'paid' | 'void';
  paidAt?: string | null;
  createdAt: string;
  client?: { firstName?: string; lastName?: string; email?: string; role?: string } | null;
}
export interface FinanceSummary {
  pendingCount: number;
  pendingTotal: number;
  pendingClients: number;
  paidThisMonth: number;
  paidAllTime: number;
  draftCount: number;
  byStatus: { status: string; count: number }[];
  series: { labels: string[]; collected: number[] };
}

export interface HubFile {
  _id: string;
  title: string;
  kind: 'demo' | 'video' | 'master' | 'artwork' | 'document' | 'other';
  mimeType?: string | null;
  fileSize?: number | null;
  projectId?: string | null;
  ownerId?: string | null;
  uploadedBy?: string | null;
  createdAt: string;
  project?: { title?: string } | null;
  owner?: { firstName?: string; lastName?: string } | null;
}

export interface CalItem {
  id: string;
  type: 'task' | 'meeting' | 'release' | 'booking' | 'gig' | 'event';
  title: string;
  date: string;
  allDay: boolean;
  link: string;
}

export interface Activity {
  _id: string;
  kind: string;
  message: string;
  link?: string | null;
  createdAt: string;
  actor?: { firstName?: string; lastName?: string } | null;
}

export interface HubNote { id: string; kind: string; title: string; at: string; link: string }

export interface Person {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: 'admin' | 'team' | 'artist' | 'client';
  department?: string | null;
  company?: string | null;
  phone?: string | null;
  isActive?: boolean;
  artistId?: string | null;
  createdAt?: string;
  artist?: { name?: string } | null;
}

export interface MyContract {
  _id: string;
  agreementId: string;
  title: string;
  type: string;
  agreementStatus: string;
  myStatus: 'pending' | 'viewed' | 'signed';
  myRole?: string | null;
  signedAt?: string | null;
  createdAt: string;
  signUrl: string;
  pdfUrl: string;
}

type Q = Record<string, string | undefined>;
const qs = (p: Q = {}) => {
  const s = new URLSearchParams(Object.entries(p).filter(([, v]) => v) as [string, string][]).toString();
  return s ? `?${s}` : '';
};

export const hub = {
  tasks: (p?: Q) => api.get<{ tasks: HubTask[] }>(`/hub/tasks${qs(p)}`),
  createTask: (b: Record<string, unknown>) => api.post<{ task: HubTask }>('/hub/tasks', b),
  updateTask: (id: string, b: Record<string, unknown>) => api.patch<{ task: HubTask }>(`/hub/tasks/${id}`, b),
  deleteTask: (id: string) => api.delete(`/hub/tasks/${id}`),

  projects: (p?: Q) => api.get<{ projects: HubProject[] }>(`/hub/projects${qs(p)}`),
  createProject: (b: Record<string, unknown>) => api.post<{ project: HubProject }>('/hub/projects', b),
  updateProject: (id: string, b: Record<string, unknown>) => api.patch<{ project: HubProject }>(`/hub/projects/${id}`, b),
  deleteProject: (id: string) => api.delete(`/hub/projects/${id}`),
  addDeliverable: (projectId: string, title: string) => api.post<{ deliverable: Deliverable }>(`/hub/projects/${projectId}/deliverables`, { title }),
  updateDeliverable: (id: string, b: Record<string, unknown>) => api.patch<{ deliverable: Deliverable }>(`/hub/deliverables/${id}`, b),
  deleteDeliverable: (id: string) => api.delete(`/hub/deliverables/${id}`),

  meetings: (p?: Q) => api.get<{ meetings: HubMeeting[] }>(`/hub/meetings${qs(p)}`),
  createMeeting: (b: Record<string, unknown>) => api.post<{ meeting: HubMeeting }>('/hub/meetings', b),
  updateMeeting: (id: string, b: Record<string, unknown>) => api.put<{ meeting: HubMeeting }>(`/hub/meetings/${id}`, b),
  deleteMeeting: (id: string) => api.delete(`/hub/meetings/${id}`),

  requests: (p?: Q) => api.get<{ requests: BookingRequest[] }>(`/hub/booking-requests${qs(p)}`),
  createRequest: (b: Record<string, unknown>) => api.post<{ request: BookingRequest }>('/hub/booking-requests', b),
  updateRequest: (id: string, b: Record<string, unknown>) => api.patch<{ request: BookingRequest }>(`/hub/booking-requests/${id}`, b),

  finances: (p?: Q) => api.get<{ invoices: Invoice[]; summary: FinanceSummary }>(`/hub/finances${qs(p)}`),
  createInvoice: (b: Record<string, unknown>) => api.post('/hub/invoices', b),
  updateInvoice: (id: string, status: string) => api.patch(`/hub/invoices/${id}`, { status }),
  deleteInvoice: (id: string) => api.delete(`/hub/invoices/${id}`),

  files: (p?: Q) => api.get<{ files: HubFile[] }>(`/hub/files${qs(p)}`),
  signUpload: (b: Record<string, unknown>) =>
    api.post<{ path: string; token: string; signedUrl: string }>('/hub/files', { action: 'sign', ...b }),
  confirmUpload: (b: Record<string, unknown>) => api.post<{ file: HubFile }>('/hub/files', { action: 'confirm', ...b }),
  deleteFile: (id: string) => api.delete(`/hub/files/${id}`),
  fileUrl: (id: string) => `/api/hub/files/${id}`,

  calendar: (from: string, to: string) => api.get<{ items: CalItem[] }>(`/hub/calendar${qs({ from, to })}`),
  activity: (p?: Q) => api.get<{ activity: Activity[] }>(`/hub/activity${qs(p)}`),
  notifications: () => api.get<{ notifications: HubNote[]; count: number }>('/hub/notifications'),
  people: (p?: Q) => api.get<{ people: Person[] }>(`/hub/people${qs(p)}`),
  updatePerson: (id: string, b: Record<string, unknown>) => api.patch<{ person: Person }>(`/hub/people/${id}`, b),
  contracts: () => api.get<{ contracts: MyContract[] }>('/hub/contracts'),
};
