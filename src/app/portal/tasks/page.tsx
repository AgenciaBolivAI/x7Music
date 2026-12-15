'use client';

import { Suspense } from 'react';
import TasksBoard from '@/components/hub/TasksBoard';

export default function TasksPage() {
  return (
    <Suspense>
      <TasksBoard admin={false} />
    </Suspense>
  );
}
