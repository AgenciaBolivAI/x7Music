'use client';

import { Suspense } from 'react';
import MeetingsBoard from '@/components/hub/MeetingsBoard';

export default function MeetingsPage() {
  return (
    <Suspense>
      <MeetingsBoard />
    </Suspense>
  );
}
