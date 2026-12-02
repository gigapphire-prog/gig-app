import { useState } from 'react';
import { Loader2, Check, X, RefreshCw, Play, CheckCircle2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import StatusBadge from '@/components/gig/StatusBadge';
import DepositPayPanel from '@/components/payments/DepositPayPanel';
import { formatDate } from '@/lib/gig';

const ACTIVE = ['pending', 'awaiting_worker_acceptance', 'accepted', 'confirmed', 'on_the_way', 'in_progress', 'reschedule_requested', 'rescheduled'];

export default function BookingList({ bookings, role, onChange, empty = 'No bookings here yet.' }) {
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [rescheduleFor, setRescheduleFor] = useState(null);
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('09:00');
  const [reason, setReason] = useState('');

  const run = async (booking, action, extra = {}) => {
    setBusy(`${booking.id}:${action}`);
    setError('');
    try {
      const res = await base44.functions.invoke('bookingOps', { action, booking_id: booking.id, ...extra });
      if (res.data?.error) setError(res.data.error);
      else {
        setRescheduleFor(null);
        setReason('');
        await onChange();
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Could not update the booking');
    } finally {
      setBusy('');
    }
  };

  if (!bookings.length) {
    return <p className="rounded-xl border border-dashed border-black/15 bg-white px-4 py-8 text-center text-[12.5px] text-brand-ink/50">{empty}</p>;
  }

  return (
    <div className="space-y-3">
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}
      {bookings.map((b) => {
        const isWorker = role === 'worker';
        const active = ACTIVE.includes(b.status);
        const awaiting = ['awaiting_worker_acceptance', 'pending'].includes(b.status);
        const canReschedule = active && b.status !== 'reschedule_requested';
        const incomingRequest = b.status === 'reschedule_requested' && b.requested_by !== role;
        return (
          <div key={b.id} className="rounded-xl border border-black/10 bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-[13px] font-semibold">{b.service_category} · {b.job_title}</p>
                <p className="mt-0.5 text-[12px] text-brand-ink/55">
                  {formatDate(b.scheduled_start, true)} – {new Date(b.scheduled_end || b.scheduled_start).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                </p>
                <p className="text-[11.5px] text-brand-ink/45">
                  {isWorker ? b.customer_name || b.customer_email : b.worker_name || b.worker_email}
                  {b.address ? ` · ${b.address}, ${b.city || ''} ${b.state || ''}` : b.city ? ` · ${b.city}, ${b.state || ''}` : ''}
                </p>
                {b.booking_ref && <p className="mt-0.5 text-[10.5px] uppercase tracking-wider text-brand-ink/35">{b.booking_ref}</p>}
              </div>
              <StatusBadge status={b.status} />
            </div>

            {b.status === 'reschedule_requested' && b.requested_start && (
              <p className="mt-2 rounded-lg bg-purple-50 px-3 py-2 text-[11.5px] text-purple-800">
                {b.requested_by === 'worker' ? 'Worker' : 'Customer'} asked to move this to {formatDate(b.requested_start, true)}.
              </p>
            )}
            {b.status === 'accepted' && (
              <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[11.5px] text-amber-800">
                Accepted. The booking is confirmed once payment is complete.
              </p>
            )}

            {!isWorker && active && (
              <DepositPayPanel booking={b} onPaid={onChange} />
            )}

            <div className="mt-3 flex flex-wrap gap-2">
              {isWorker && awaiting && (
                <>
                  <button onClick={() => run(b, 'accept')} disabled={Boolean(busy)} className="inline-flex items-center gap-1.5 rounded-full bg-brand-orange px-4 py-2 text-[11.5px] font-semibold text-white disabled:opacity-60">
                    {busy === `${b.id}:accept` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} Accept
                  </button>
                  <button onClick={() => run(b, 'decline')} disabled={Boolean(busy)} className="inline-flex items-center gap-1.5 rounded-full border border-black/15 px-4 py-2 text-[11.5px] font-semibold disabled:opacity-60">
                    <X className="h-3.5 w-3.5" /> Decline
                  </button>
                </>
              )}
              {incomingRequest && (
                <>
                  <button onClick={() => run(b, 'respond_reschedule', { approve: true })} disabled={Boolean(busy)} className="inline-flex items-center gap-1.5 rounded-full bg-brand-black px-4 py-2 text-[11.5px] font-semibold text-white disabled:opacity-60">
                    <Check className="h-3.5 w-3.5" /> Approve new time
                  </button>
                  <button onClick={() => run(b, 'respond_reschedule', { approve: false })} disabled={Boolean(busy)} className="inline-flex items-center gap-1.5 rounded-full border border-black/15 px-4 py-2 text-[11.5px] font-semibold disabled:opacity-60">
                    Keep current time
                  </button>
                </>
              )}
              {isWorker && ['accepted', 'confirmed', 'rescheduled'].includes(b.status) && (
                <button onClick={() => run(b, 'start')} disabled={Boolean(busy)} className="inline-flex items-center gap-1.5 rounded-full border border-black/15 px-4 py-2 text-[11.5px] font-semibold disabled:opacity-60">
                  <Play className="h-3.5 w-3.5" /> Start work
                </button>
              )}
              {isWorker && b.status === 'in_progress' && (
                <button onClick={() => run(b, 'complete')} disabled={Boolean(busy)} className="inline-flex items-center gap-1.5 rounded-full bg-brand-orange px-4 py-2 text-[11.5px] font-semibold text-white disabled:opacity-60">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Mark complete
                </button>
              )}
              {canReschedule && (
                <button onClick={() => { setRescheduleFor(b.id); setNewDate(b.booking_date || ''); setNewTime(b.start_time || '09:00'); }} className="inline-flex items-center gap-1.5 rounded-full border border-black/15 px-4 py-2 text-[11.5px] font-semibold">
                  <RefreshCw className="h-3.5 w-3.5" /> Reschedule
                </button>
              )}
              {active && (
                <button onClick={() => run(b, 'cancel', { reason })} disabled={Boolean(busy)} className="inline-flex items-center gap-1.5 rounded-full border border-black/15 px-4 py-2 text-[11.5px] font-semibold text-red-600 disabled:opacity-60">
                  <X className="h-3.5 w-3.5" /> Cancel
                </button>
              )}
            </div>

            {rescheduleFor === b.id && (
              <div className="mt-3 rounded-lg border border-black/10 bg-brand-mist/60 p-3">
                <p className="text-[12px] font-semibold">Request a new time</p>
                <div className="mt-2 flex flex-wrap items-end gap-2">
                  <input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} className="h-9 rounded-lg border border-black/10 px-2 text-[12px]" />
                  <input type="time" value={newTime} onChange={(e) => setNewTime(e.target.value)} className="h-9 rounded-lg border border-black/10 px-2 text-[12px]" />
                  <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (optional)" className="h-9 flex-1 rounded-lg border border-black/10 px-2 text-[12px]" />
                  <button onClick={() => run(b, 'request_reschedule', { date: newDate, start_time: newTime, reason })} disabled={!newDate || Boolean(busy)} className="rounded-full bg-brand-black px-4 py-2 text-[11.5px] font-semibold text-white disabled:opacity-50">
                    Send request
                  </button>
                  <button onClick={() => setRescheduleFor(null)} className="rounded-full border border-black/15 px-3 py-2 text-[11.5px] font-semibold">Close</button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}