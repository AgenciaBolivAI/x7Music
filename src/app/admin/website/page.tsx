'use client';

import Link from 'next/link';
import { ArrowRight, Disc3, Calendar, BookOpen, FileText, Mail, Gift, Brain, Settings, Mic2 } from 'lucide-react';
import { useHub, PageHeader } from '@/components/hub/ui';

export default function WebsitePage() {
  const { h } = useHub();
  const cards = [
    { key: 'artists', href: '/admin/artists', icon: Mic2, label: h('nav.artists') },
    { key: 'releases', href: '/admin/releases', icon: Disc3, label: h('tabs.releases') },
    { key: 'events', href: '/admin/events', icon: Calendar, label: h('tabs.events') },
    { key: 'blog', href: '/admin/blog', icon: BookOpen, label: h('tabs.blog') },
    { key: 'services', href: '/admin/services', icon: FileText, label: h('tabs.services') },
    { key: 'newsletter', href: '/admin/subscribers', icon: Mail, label: h('tabs.newsletter') },
    { key: 'resources', href: '/admin/resources', icon: Gift, label: h('tabs.resources') },
    { key: 'brain', href: '/admin/brain', icon: Brain, label: h('tabs.brain') },
    { key: 'settings', href: '/admin/settings', icon: Settings, label: h('tabs.settings') },
  ];
  return (
    <div>
      <PageHeader title={h('website.title')} subtitle={h('website.subtitle')} />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {cards.map(({ key, href, icon: Icon, label }) => (
          <Link key={key} href={href} className="card p-5 flex items-start gap-4 hover:border-brand-red/40 hover:-translate-y-0.5 transition-all">
            <div className="w-11 h-11 rounded-xl bg-hub-accent-soft text-brand-red flex items-center justify-center shrink-0"><Icon size={22} /></div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-white">{label}</p>
              <p className="text-sm text-brand-gray-muted">{h(`website.${key}`)}</p>
            </div>
            <ArrowRight size={18} className="text-brand-red mt-1" />
          </Link>
        ))}
      </div>
    </div>
  );
}
