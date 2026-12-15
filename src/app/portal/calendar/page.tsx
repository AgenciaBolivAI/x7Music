'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { MonthCalendar } from '@/components/hub/Calendar';
import { useHub, PageHeader } from '@/components/hub/ui';

function CalendarView() {
  const { h } = useHub();
  const sp = useSearchParams();
  return (
    <div>
      <PageHeader title={h('calendar.title')} subtitle={h('calendar.subtitle')} />
      <MonthCalendar initialDate={sp.get('date') ?? undefined} />
    </div>
  );
}

export default function CalendarPage() {
  return (
    <Suspense>
      <CalendarView />
    </Suspense>
  );
}
