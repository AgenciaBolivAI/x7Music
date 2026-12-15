'use client';

import { AdminRoute } from '@/components/auth/RouteGuards';
import HubShell from '@/components/hub/HubShell';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminRoute>
      <HubShell area="admin">{children}</HubShell>
    </AdminRoute>
  );
}
