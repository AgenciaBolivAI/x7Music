'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { ArtistHome, TeamHome, ClientHome } from '@/components/hub/PortalHomes';

export default function PortalHome() {
  const { user } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (user?.role === 'admin') router.replace('/admin');
  }, [user, router]);
  if (!user || user.role === 'admin') return null;
  if (user.role === 'artist') return <ArtistHome />;
  if (user.role === 'team') return <TeamHome />;
  return <ClientHome />;
}
