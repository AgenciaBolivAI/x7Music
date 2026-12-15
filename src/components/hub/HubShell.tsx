'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Bell, ChevronDown, Sun, Moon, Languages, Menu, X, LogOut, Settings, ExternalLink, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getUnreadCount } from '@/api/messageApi';
import { hub, type HubNote } from '@/api/hubApi';
import AgentWidget from '@/components/agent/AgentWidget';
import { NAV, activeItem, activeTab, type HubRoleKey } from './nav';
import { useHub, Avatar } from './ui';

function Logo() {
  return (
    <Link href="/" className="block select-none" aria-label="X7 Music Group">
      <span className="flex items-baseline gap-1.5 font-hub italic font-extrabold text-[30px] leading-none tracking-tight">
        <span className="text-white hub-on-dark">X7</span>
        <span className="text-[#3B82F6] not-italic">HUB</span>
      </span>
      <span className="block mt-1.5 text-[11px] font-semibold tracking-[0.18em] text-slate-300">X7 MUSIC GROUP</span>
    </Link>
  );
}

function useClickAway(onAway: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && onAway();
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [onAway]);
  return ref;
}

export default function HubShell({ area, children }: { area: 'admin' | 'portal'; children: ReactNode }) {
  const { user, logout } = useAuth();
  const { h, language, setLanguage, ago } = useHub();
  const pathname = usePathname() || '/';
  const role: HubRoleKey = area === 'admin' ? 'admin' : ((user?.role === 'admin' ? 'client' : user?.role) as HubRoleKey) || 'client';
  const items = NAV[role];
  const current = activeItem(items, pathname);
  const tab = activeTab(current, pathname);

  const [drawer, setDrawer] = useState(false);
  const [dark, setDark] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notes, setNotes] = useState<HubNote[]>([]);
  const [unread, setUnread] = useState(0);
  const bellRef = useClickAway(() => setBellOpen(false));
  const menuRef = useClickAway(() => setMenuOpen(false));

  useEffect(() => { setDark(localStorage.getItem('x7_hub_theme') === 'dark'); }, []);
  useEffect(() => { setDrawer(false); setBellOpen(false); setMenuOpen(false); }, [pathname]);
  useEffect(() => {
    const load = () => {
      hub.notifications().then((r) => setNotes(r.data.notifications)).catch(() => {});
      if (area === 'admin') getUnreadCount().then((r) => setUnread(r.data.count)).catch(() => {});
    };
    load();
    const id = setInterval(load, 60_000);
    return () => clearInterval(id);
  }, [area]);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    localStorage.setItem('x7_hub_theme', next ? 'dark' : 'light');
  };

  const title =
    role === 'admin' ? h('titles.admin')
      : role === 'artist' ? h('titles.artist', { name: `${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim() })
      : role === 'team' ? h('titles.team')
      : h('titles.client');

  const sidebar = (
    <aside className="w-[248px] shrink-0 h-full bg-hub-nav flex flex-col hub-on-dark">
      <div className="px-6 pt-7 pb-8 flex items-start justify-between">
        <Logo />
        <button onClick={() => setDrawer(false)} className="lg:hidden text-slate-400 hover:text-white p-1" aria-label={h('top.closeMenu')}>
          <X size={20} />
        </button>
      </div>
      <nav className="flex-1 overflow-y-auto px-4 pb-6">
        <ul className="space-y-1">
          {items.map((it) => {
            const Icon = it.icon;
            const on = current?.key === it.key;
            return (
              <li key={it.key}>
                <Link
                  href={it.href}
                  className={`flex items-center gap-3.5 px-4 py-3 rounded-xl text-[15px] font-medium transition-colors ${
                    on ? 'bg-[#1D63ED] text-white shadow-[0_6px_16px_-6px_rgba(29,99,237,0.7)]' : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon size={20} strokeWidth={1.9} className="shrink-0" />
                  <span className="flex-1 truncate">{h(`nav.${it.key}`)}</span>
                  {it.badge === 'inbox' && unread > 0 && (
                    <span className="min-w-[1.25rem] h-5 px-1.5 rounded-full bg-[#3B82F6] text-white text-[11px] font-bold flex items-center justify-center">
                      {unread > 99 ? '99+' : unread}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );

  return (
    <div className={`hub hub-shell font-hub min-h-screen flex ${dark ? 'dark' : ''}`}>
      {/* Desktop sidebar */}
      <div className="hidden lg:block bg-hub-nav shrink-0">
        <div className="sticky top-0 h-screen">{sidebar}</div>
      </div>
      {/* Mobile drawer */}
      {drawer && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div className="h-full">{sidebar}</div>
          <button className="flex-1 bg-black/50" aria-label={h('top.closeMenu')} onClick={() => setDrawer(false)} />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 bg-brand-gray/90 backdrop-blur border-b border-hub-line">
          <div className="h-[72px] px-4 sm:px-6 lg:px-8 flex items-center gap-3">
            <button className="lg:hidden p-2 -ml-2 rounded-lg text-white hover:bg-white/5" onClick={() => setDrawer(true)} aria-label={h('top.menu')}>
              <Menu size={22} />
            </button>
            <h1 className="flex-1 min-w-0 truncate text-lg sm:text-2xl font-bold text-white tracking-tight">
              <span className="hidden sm:inline">X7 HUB / </span>{title}
            </h1>

            <button onClick={() => setLanguage(language === 'es' ? 'en' : 'es')} className="hidden sm:flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-sm font-semibold text-brand-gray-muted hover:text-white hover:bg-white/5" title={h('top.language')}>
              <Languages size={18} /> {language === 'es' ? 'EN' : 'ES'}
            </button>
            <button onClick={toggleTheme} className="p-2 rounded-lg text-brand-gray-muted hover:text-white hover:bg-white/5" aria-label={dark ? h('top.light') : h('top.dark')} title={dark ? h('top.light') : h('top.dark')}>
              {dark ? <Sun size={20} /> : <Moon size={20} />}
            </button>

            {/* Notifications */}
            <div className="relative" ref={bellRef}>
              <button onClick={() => setBellOpen((o) => !o)} className="relative p-2 rounded-lg text-white hover:bg-white/5" aria-label={h('top.notifications')}>
                <Bell size={22} />
                {notes.length > 0 && <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-[#1D63ED] ring-2 ring-brand-gray" />}
              </button>
              {bellOpen && (
                <div className="absolute right-0 mt-2 w-[340px] max-w-[calc(100vw-2rem)] card p-0 z-50">
                  <p className="px-4 py-3 border-b border-hub-line font-bold text-white">{h('top.notifications')}</p>
                  {notes.length === 0 ? (
                    <p className="px-4 py-6 text-sm text-brand-gray-muted text-center">{h('top.allCaughtUp')}</p>
                  ) : (
                    <ul className="max-h-[360px] overflow-y-auto divide-y divide-hub-line">
                      {notes.map((n) => (
                        <li key={n.id}>
                          <Link href={n.link} className="block px-4 py-3 hover:bg-white/[0.03]">
                            <span className="block text-sm font-semibold text-white truncate">{n.title}</span>
                            <span className="block text-xs text-brand-gray-muted">
                              {n.at ? ago(n.at.length === 10 ? `${n.at}T12:00:00` : n.at) : ''}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* Account menu */}
            <div className="relative" ref={menuRef}>
              <button onClick={() => setMenuOpen((o) => !o)} className="flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-full hover:bg-white/5">
                <Avatar first={user?.firstName} last={user?.lastName} src={user?.avatarUrl} size={38} />
                <span className="hidden md:block text-[15px] font-semibold text-white max-w-[140px] truncate">{user?.firstName}</span>
                <ChevronDown size={16} className="hidden md:block text-brand-gray-muted" />
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-2 w-60 card p-1.5 z-50">
                  <div className="px-3 py-2">
                    <p className="text-sm font-bold text-white truncate">{user?.firstName} {user?.lastName}</p>
                    <p className="text-xs text-brand-gray-muted truncate">{user?.email}</p>
                    <p className="text-xs text-brand-red font-semibold mt-0.5">{h(`roles.${user?.role ?? 'client'}`)}</p>
                  </div>
                  <div className="h-px bg-hub-line my-1" />
                  <Link href={area === 'admin' ? '/admin/settings' : '/portal/profile'} className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-white hover:bg-white/5">
                    {area === 'admin' ? <Settings size={16} /> : <User size={16} />} {area === 'admin' ? h('top.settings') : h('nav.profile')}
                  </Link>
                  <button onClick={() => setLanguage(language === 'es' ? 'en' : 'es')} className="sm:hidden w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-white hover:bg-white/5">
                    <Languages size={16} /> {h('top.language')}
                  </button>
                  <Link href="/" className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-white hover:bg-white/5">
                    <ExternalLink size={16} /> {h('top.publicSite')}
                  </Link>
                  <button onClick={logout} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-red-500 hover:bg-red-500/10">
                    <LogOut size={16} /> {h('top.logout')}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Section tabs */}
          {current?.tabs && (
            <nav className="px-4 sm:px-6 lg:px-8 flex gap-1 overflow-x-auto -mb-px">
              {current.tabs.map((t) => (
                <Link
                  key={t.href}
                  href={t.href}
                  className={`px-3 py-2.5 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${
                    tab === t.href ? 'border-brand-red text-brand-red' : 'border-transparent text-brand-gray-muted hover:text-white'
                  }`}
                >
                  {h(`tabs.${t.key}`)}
                </Link>
              ))}
            </nav>
          )}
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          <div className="max-w-[1400px] mx-auto">{children}</div>
        </main>

        <footer className="pl-4 pr-24 sm:pl-6 lg:pl-8 py-5 border-t border-hub-line text-xs text-brand-gray-muted flex flex-wrap items-center justify-between gap-2">
          <span>{h('footer.rights', { year: new Date().getFullYear() })}</span>
          <a href="https://bolivai.com" target="_blank" rel="noopener noreferrer" className="font-semibold hover:text-brand-red">
            Made by BolivAI
          </a>
        </footer>
      </div>
      <AgentWidget />
    </div>
  );
}
