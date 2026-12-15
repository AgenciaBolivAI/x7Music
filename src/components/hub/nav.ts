import {
  Home, CheckSquare, CalendarDays, Users, Mic2, Music, Layers, FileText, Folder, BarChart3,
  MonitorSmartphone, Ticket, FolderKanban, Wallet, User, Video, UsersRound, Send, Inbox, Receipt,
  type LucideIcon,
} from 'lucide-react';

export interface NavTab { key: string; href: string }
export interface NavItem { key: string; href: string; icon: LucideIcon; exact?: boolean; tabs?: NavTab[]; badge?: 'inbox' }

export type HubRoleKey = 'admin' | 'team' | 'artist' | 'client';

// Labels are locale keys under hub.nav.* (items) and hub.tabs.* (tabs).
export const NAV: Record<HubRoleKey, NavItem[]> = {
  admin: [
    { key: 'home', href: '/admin', icon: Home, exact: true },
    {
      key: 'tasks', href: '/admin/tasks', icon: CheckSquare,
      tabs: [
        { key: 'tasks', href: '/admin/tasks' }, { key: 'projects', href: '/admin/projects' },
        { key: 'meetings', href: '/admin/meetings' }, { key: 'activity', href: '/admin/activity' },
      ],
    },
    { key: 'calendar', href: '/admin/calendar', icon: CalendarDays },
    {
      key: 'clients', href: '/admin/clients', icon: Users, badge: 'inbox',
      tabs: [
        { key: 'clients', href: '/admin/clients' }, { key: 'people', href: '/admin/people' },
        { key: 'inbox', href: '/admin/inbox' },
      ],
    },
    { key: 'artists', href: '/admin/artists', icon: Mic2 },
    { key: 'catalog', href: '/admin/catalog', icon: Music },
    {
      key: 'publishing', href: '/admin/publishing', icon: Layers,
      tabs: [{ key: 'pro', href: '/admin/publishing' }, { key: 'splitSheets', href: '/admin/split-sheets' }],
    },
    {
      key: 'contracts', href: '/admin/agreements', icon: FileText,
      tabs: [{ key: 'agreements', href: '/admin/agreements' }, { key: 'templates', href: '/admin/agreement-templates' }],
    },
    {
      key: 'files', href: '/admin/files', icon: Folder,
      tabs: [{ key: 'hubFiles', href: '/admin/files' }, { key: 'documents', href: '/admin/documents' }],
    },
    { key: 'finances', href: '/admin/finances', icon: BarChart3 },
    {
      key: 'website', href: '/admin/website', icon: MonitorSmartphone,
      tabs: [
        { key: 'website', href: '/admin/website' }, { key: 'releases', href: '/admin/releases' },
        { key: 'events', href: '/admin/events' }, { key: 'blog', href: '/admin/blog' },
        { key: 'services', href: '/admin/services' }, { key: 'newsletter', href: '/admin/subscribers' },
        { key: 'resources', href: '/admin/resources' }, { key: 'brain', href: '/admin/brain' },
        { key: 'settings', href: '/admin/settings' },
      ],
    },
    {
      key: 'booking', href: '/admin/booking-requests', icon: Ticket,
      tabs: [
        { key: 'bookingRequests', href: '/admin/booking-requests' }, { key: 'consultations', href: '/admin/bookings' },
        { key: 'availability', href: '/admin/availability' },
      ],
    },
  ],
  artist: [
    { key: 'home', href: '/portal', icon: Home, exact: true },
    {
      key: 'myProjects', href: '/portal/projects', icon: FolderKanban,
      tabs: [{ key: 'projects', href: '/portal/projects' }, { key: 'catalog', href: '/portal/catalog' }],
    },
    { key: 'tasks', href: '/portal/tasks', icon: CheckSquare },
    {
      key: 'calendar', href: '/portal/calendar', icon: CalendarDays,
      tabs: [{ key: 'calendar', href: '/portal/calendar' }, { key: 'meetings', href: '/portal/meetings' }],
    },
    {
      key: 'files', href: '/portal/files', icon: Folder,
      tabs: [{ key: 'files', href: '/portal/files' }, { key: 'documents2', href: '/portal/documents' }],
    },
    { key: 'account', href: '/portal/account', icon: Wallet },
    { key: 'profile', href: '/portal/profile', icon: User },
  ],
  team: [
    { key: 'home', href: '/portal', icon: Home, exact: true },
    { key: 'tasks', href: '/portal/tasks', icon: CheckSquare },
    { key: 'projects', href: '/portal/projects', icon: Layers },
    { key: 'calendar', href: '/portal/calendar', icon: CalendarDays },
    { key: 'files', href: '/portal/files', icon: Folder },
    { key: 'meetings', href: '/portal/meetings', icon: Video },
    { key: 'team', href: '/portal/team', icon: UsersRound },
  ],
  client: [
    { key: 'home', href: '/portal', icon: Home, exact: true },
    { key: 'booking', href: '/portal/booking', icon: Send },
    {
      key: 'requests', href: '/portal/requests', icon: Inbox,
      tabs: [{ key: 'myRequests', href: '/portal/requests' }, { key: 'myConsultations', href: '/portal/bookings' }],
    },
    {
      key: 'quotes', href: '/portal/quotes', icon: Receipt,
      tabs: [{ key: 'quotes', href: '/portal/quotes' }, { key: 'account', href: '/portal/account' }],
    },
    { key: 'contracts', href: '/portal/contracts', icon: FileText },
    {
      key: 'files', href: '/portal/files', icon: Folder,
      tabs: [{ key: 'files', href: '/portal/files' }, { key: 'documents2', href: '/portal/documents' }],
    },
    { key: 'profile', href: '/portal/profile', icon: User },
  ],
};

const under = (path: string, href: string) => path === href || path.startsWith(`${href}/`);

/** The nav item the current path belongs to (by its own href or any of its tabs). */
export function activeItem(items: NavItem[], path: string): NavItem | undefined {
  return (
    items.find((i) => (i.exact ? path === i.href : under(path, i.href))) ??
    items.find((i) => i.tabs?.some((t) => under(path, t.href)))
  );
}

export function activeTab(item: NavItem | undefined, path: string): string | undefined {
  if (!item?.tabs) return undefined;
  // longest matching href wins (e.g. /admin/files vs /admin/files/…)
  return [...item.tabs].sort((a, b) => b.href.length - a.href.length).find((t) => under(path, t.href))?.href;
}

