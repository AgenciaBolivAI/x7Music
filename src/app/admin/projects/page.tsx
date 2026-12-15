'use client';

import { Suspense } from 'react';
import ProjectsBoard from '@/components/hub/ProjectsBoard';

export default function ProjectsPage() {
  return (
    <Suspense>
      <ProjectsBoard />
    </Suspense>
  );
}
