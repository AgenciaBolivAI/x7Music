'use client';

import { ProtectedRoute } from '@/components/auth/RouteGuards';
import HubShell from '@/components/hub/HubShell';

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <HubShell area="portal">{children}</HubShell>
    </ProtectedRoute>
  );
}
