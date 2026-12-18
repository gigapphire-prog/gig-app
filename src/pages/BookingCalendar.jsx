import { useCallback, useEffect, useState } from 'react';
import { Loader2, CalendarDays } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PageHead from '@/components/gig/PageHead';
import BookingRequestForm from '@/components/booking/BookingRequestForm';
import BookingList from '@/components/booking/BookingList';
import CalendarNotes from '@/components/calendar/CalendarNotes';
import GoogleCalendarCard from '@/components/calendar/GoogleCalendarCard';

const CLOSED = ['completed', 'declined', 'expired', 'cancelled_by_customer', 'cancelled_by_worker', 'cancelled', 'disputed'];

export default function BookingCalendar() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('upcoming');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await base44.functions.invoke('bookingOps', { action: 'list', role: 'customer' });
      if (res.data?.error) setError(res.data.error);
      else setBookings(res.data?.bookings || []);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Could not load your bookings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const now = Date.now();
  const upcoming = bookings.filter((b) => !CLOSED.includes(b.status) && new Date(b.scheduled_start || 0).getTime() >= now);
  const past = bookings.filter((b) => !upcoming.includes(b));

  return (
    <div className="mx-auto max-w-4xl">
      <PageHead
        eyebrow="Booking calendar"
        title="Book a service"
        subtitle="Pick a trade, a verified worker and an open time. The worker confirms and the slot is held while you both agree."
      />

      {error && <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}

      <BookingRequestForm onCreated={load} />

      <div className="mt-6 flex items-center gap-2">
        {[['upcoming', `Upcoming (${upcoming.length})`], ['past', `Past (${past.length})`]].map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`rounded-full px-4 py-2 text-[12px] font-semibold transition ${tab === key ? 'bg-brand-black text-white' : 'border border-black/10 bg-white text-brand-ink/60'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-3">
        {loading ? (
          <div className="flex justify-center py-10"><Loader2 className="h-5 w-5 animate-spin text-brand-orange" /></div>
        ) : tab === 'upcoming' ? (
          <BookingList
            bookings={upcoming}
            role="customer"
            onChange={load}
            empty="No upcoming bookings. Request one above."
          />
        ) : (
          <BookingList
            bookings={past}
            role="customer"
            onChange={load}
            empty="No past bookings yet."
          />
        )}
      </div>

      <GoogleCalendarCard />

      <CalendarNotes role="customer" />

      <p className="mt-6 flex items-start gap-2 rounded-xl border border-black/10 bg-white p-4 text-[11.5px] leading-relaxed text-brand-ink/50">
        <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-brand-orange" />
        A request holds the time slot for 30 minutes while the worker responds. Bookings confirm once the worker accepts and payment is complete. Cancellations follow GIG's policy, and a paid booking is cancelled from the job page so any fee and refund are applied correctly.
      </p>
    </div>
  );
}