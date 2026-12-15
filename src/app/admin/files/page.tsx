'use client';

import { Suspense } from 'react';
import FilesBoard from '@/components/hub/FilesBoard';

export default function FilesPage() {
  return (
    <Suspense>
      <FilesBoard />
    </Suspense>
  );
}
