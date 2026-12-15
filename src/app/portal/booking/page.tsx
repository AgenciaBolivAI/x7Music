'use client';

import { useRouter } from 'next/navigation';
import BookingRequestForm from '@/components/hub/BookingRequestForm';
import { useHub, PageHeader } from '@/components/hub/ui';

export default function BookingPage() {
  const { h } = useHub();
  const router = useRouter();
  return (
    <div className="max-w-2xl">
      <PageHeader title={h('client.requestTitle')} subtitle={h('requests.mineSubtitle')} />
      <section className="card p-5 sm:p-6">
        <BookingRequestForm onSent={() => router.push('/portal/requests')} />
      </section>
    </div>
  );
}
