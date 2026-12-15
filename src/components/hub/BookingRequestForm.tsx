'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CalendarDays, Send } from 'lucide-react';
import { getArtists } from '@/api/artistApi';
import { hub, type BookingRequest } from '@/api/hubApi';
import { useHub, Field, ymd } from './ui';

/** Client: request an X7 artist for an event. */
export default function BookingRequestForm({ onSent, compact }: { onSent?: (r: BookingRequest) => void; compact?: boolean }) {
  const { h } = useHub();
  const [artists, setArtists] = useState<{ _id: string; name: string }[]>([]);
  const [f, setF] = useState({ eventDate: '', artistId: '', eventName: '', city: '', venue: '', details: '' });
  const [sending, setSending] = useState(false);
  useEffect(() => { getArtists().then((r) => setArtists(r.data.artists ?? [])).catch(() => {}); }, []);

  const req = <span className="text-red-500"> *</span>;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.eventDate || !f.artistId || f.eventName.trim().length < 2) { toast.error(h('common.required')); return; }
    if (f.eventDate < ymd(new Date())) { toast.error(h('client.pastDate')); return; }
    setSending(true);
    try {
      const { data } = await hub.createRequest({
        artistId: f.artistId, eventName: f.eventName.trim(), eventDate: f.eventDate,
        city: f.city || null, venue: f.venue || null, details: f.details || null,
      });
      toast.success(h('client.sent'));
      setF({ eventDate: '', artistId: '', eventName: '', city: '', venue: '', details: '' });
      onSent?.(data.request);
    } catch {
      toast.error(h('common.error'));
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <label className="block">
        <span className="label text-white font-semibold">{h('client.eventDate')}{req}</span>
        <div className="relative">
          <CalendarDays size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-gray-muted pointer-events-none" />
          <input type="date" min={ymd(new Date())} className="input pl-10" value={f.eventDate} onChange={(e) => setF({ ...f, eventDate: e.target.value })} required />
        </div>
      </label>
      <label className="block">
        <span className="label text-white font-semibold">{h('client.artist')}{req}</span>
        <select className="input" value={f.artistId} onChange={(e) => setF({ ...f, artistId: e.target.value })} required>
          <option value="">{h('client.selectArtist')}</option>
          {artists.map((a) => <option key={a._id} value={a._id}>{a.name}</option>)}
        </select>
      </label>
      <label className="block">
        <span className="label text-white font-semibold">{h('client.event')}{req}</span>
        <input className="input" placeholder={h('client.eventPh')} value={f.eventName} onChange={(e) => setF({ ...f, eventName: e.target.value })} maxLength={200} required />
      </label>
      {!compact && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label={h('client.city')}>
              <input className="input" placeholder={h('client.cityPh')} value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} maxLength={120} />
            </Field>
            <Field label={h('client.venue')}>
              <input className="input" placeholder={h('client.venuePh')} value={f.venue} onChange={(e) => setF({ ...f, venue: e.target.value })} maxLength={200} />
            </Field>
          </div>
          <Field label={h('client.details')}>
            <textarea className="input min-h-[100px]" placeholder={h('client.detailsPh')} value={f.details} onChange={(e) => setF({ ...f, details: e.target.value })} maxLength={3000} />
          </Field>
        </>
      )}
      <button type="submit" className="btn-primary w-full gap-2" disabled={sending}>
        <Send size={17} /> {h('client.send')}
      </button>
    </form>
  );
}
