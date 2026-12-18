import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, CalendarDays, ArrowRight } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import PageHead from '@/components/gig/PageHead';
import BookingList from '@/components/booking/BookingList';
import TimeOffManager from '@/components/booking/TimeOffManager';
import CalendarNotes from '@/components/calendar/CalendarNotes';
import GoogleCalendarCard from '@/components/calendar/GoogleCalendarCard';

const OPEN = ['pending', 'awaiting_worker_acceptance'];
const RESCHEDULE = ['reschedule_requested'];
const LIVE = ['accepted', 'confirmed', 'on_the_way', 'in_progress', 'rescheduled'];
const DONE = ['completed'];

export default function WorkerSchedule() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await base44.functions.invoke('bookingOps', { action: 'list', role: 'worker' });
      if (res.data?.error) setError(res.data.error);
      else setBookings(res.data?.bookings || []);
      if (user?.id) {
        const page = await base44.entities.WorkerProfile.filter({ user_id: user.id });
        setProfile((page.items || [])[0] || null);
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Could not load your schedule');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => { load(); }, [load]);

  if (loading) {
    return <div className="flex min-h-[50vh] items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-brand-orange" /></div>;
  }

  const pick = (statuses) => bookings.filter((b) => statuses.includes(b.status));
  const requests = pick(OPEN);
  const reschedules = pick(RESCHEDULE);
  const live = pick(LIVE);
  const completed = pick(DONE);

  return (
    <div className="mx-auto max-w-4xl">
      <PageHead
        eyebrow="Calendar"
        title="Your schedule"
        subtitle="Accept requests, manage appointments and block time off. Customers only see the times you open."
        actions={
          <Link to="/availability" className="inline-flex items-center gap-1.5 rounded-full border border-black/15 bg-white px-4 py-2.5 text-[12px] font-semibold">
            Edit weekly hours <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      {error && <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}

      {!profile && (
        <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[12px] text-amber-800">
          Create your worker profile to receive booking requests.
        </p>
      )}

      <section className="mb-5">
        <p className="mb-2 flex items-center gap-2 font-display text-[15px] font-extrabold">
          <CalendarDays className="h-4 w-4 text-brand-orange" /> New requests ({requests.length})
        </p>
        <BookingList bookings={requests} role="worker" onChange={load} empty="No new booking requests." />
      </section>

      {reschedules.length > 0 && (
        <section className="mb-5">
          <p className="mb-2 font-display text-[15px] font-extrabold">Reschedule requests ({reschedules.length})</p>
          <BookingList bookings={reschedules} role="worker" onChange={load} />
        </section>
      )}

      <section className="mb-5">
        <p className="mb-2 font-display text-[15px] font-extrabold">Upcoming appointments ({live.length})</p>
        <BookingList bookings={live} role="worker" onChange={load} empty="Nothing booked yet." />
      </section>

      <section className="mb-5">
        <p className="mb-2 font-display text-[15px] font-extrabold">Completed ({completed.length})</p>
        <BookingList bookings={completed} role="worker" onChange={load} empty="No completed jobs yet." />
      </section>

      <TimeOffManager profile={profile} />

      <GoogleCalendarCard />

      <CalendarNotes role="worker" />
    </div>
  );
}