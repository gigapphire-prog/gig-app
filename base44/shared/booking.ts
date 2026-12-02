// Booking availability, conflict and reservation rules shared by the scheduling functions.
export const HOLD_MINUTES = 30;
export const HOUR = 3600 * 1000;

export const ACTIVE_BOOKING_STATUSES = [
  'pending',
  'awaiting_worker_acceptance',
  'accepted',
  'confirmed',
  'on_the_way',
  'in_progress',
  'reschedule_requested',
  'rescheduled',
];

const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));

export function bookingRef() {
  return `GIG-${Date.now().toString(36).slice(-4).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
}

export function combineLocal(dateISO, time) {
  if (!dateISO) return null;
  const t = String(time || '09:00').slice(0, 5);
  return new Date(`${dateISO}T${t}:00`);
}

export function endOf(startISO, hours) {
  return new Date(new Date(startISO).getTime() + (Number(hours) || 2) * HOUR).toISOString();
}

export function localDateKey(iso) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export async function activeBookingsForWorker(base44, workerUserId) {
  if (!workerUserId) return [];
  return arr(await base44.asServiceRole.entities.Booking.filter({
    worker_id: workerUserId,
    status: { $in: ACTIVE_BOOKING_STATUSES },
  }));
}

function overlaps(startISO, endISO, booking) {
  const bookedStart = new Date(booking.scheduled_start).getTime();
  const bookedEnd = booking.scheduled_end ? new Date(booking.scheduled_end).getTime() : bookedStart + 2 * HOUR;
  const start = new Date(startISO).getTime();
  const end = new Date(endISO).getTime();
  return start < bookedEnd && bookedStart < end;
}

export async function findBookingConflict(base44, workerUserId, startISO, endISO, excludeBookingId) {
  const list = await activeBookingsForWorker(base44, workerUserId);
  return list.find((b) => {
    if (excludeBookingId && b.id === excludeBookingId) return false;
    if (!b.scheduled_start) return false;
    return overlaps(startISO, endISO, b);
  }) || null;
}

export async function timeOffForDate(base44, workerProfileId, dateISO) {
  if (!workerProfileId || !dateISO) return [];
  return arr(await base44.asServiceRole.entities.WorkerTimeOff.filter({ worker_profile_id: workerProfileId, date: dateISO }));
}

export async function weeklyAvailability(base44, workerProfileId, dateISO) {
  if (!workerProfileId || !dateISO) return null;
  const dow = new Date(`${dateISO}T12:00:00`).getDay();
  const rows = arr(await base44.asServiceRole.entities.WorkerAvailability.filter({ worker_id: workerProfileId }));
  return rows.find((r) => Number(r.day_of_week) === dow) || null;
}

export function isTimeOffBlocking(rows, startISO, endISO) {
  const start = new Date(startISO);
  const end = new Date(endISO);
  return rows.some((r) => {
    if (r.all_day !== false) return true;
    const from = combineLocal(r.date, r.start_time || '00:00');
    const to = combineLocal(r.date, r.end_time || '23:59');
    return start < to && from < end;
  });
}

// Bookable start times for one day: inside working hours, not blocked off, no overlap, not in the past.
export async function availableSlots(base44, { workerProfileId, workerUserId, dateISO, durationHours, leadHours = 2 }) {
  const weekly = await weeklyAvailability(base44, workerProfileId, dateISO);
  if (!weekly || weekly.is_available === false) return [];
  const timeOff = await timeOffForDate(base44, workerProfileId, dateISO);
  const active = await activeBookingsForWorker(base44, workerUserId);
  const sameDay = active.filter((b) => b.scheduled_start && localDateKey(b.scheduled_start) === dateISO);
  if (sameDay.length >= Number(weekly.max_jobs_per_day || 2)) return [];

  const openStart = combineLocal(dateISO, weekly.start_time || '08:00');
  const openEnd = combineLocal(dateISO, weekly.end_time || '17:00');
  const duration = Number(durationHours) || 2;
  const earliest = Date.now() + Number(leadHours || 0) * HOUR;
  const slots = [];

  for (let t = openStart.getTime(); t + duration * HOUR <= openEnd.getTime(); t += HOUR) {
    const startISO = new Date(t).toISOString();
    const endISO = new Date(t + duration * HOUR).toISOString();
    if (t < earliest) continue;
    if (isTimeOffBlocking(timeOff, startISO, endISO)) continue;
    if (active.some((b) => b.scheduled_start && overlaps(startISO, endISO, b))) continue;
    slots.push(startISO);
  }
  return slots;
}

// A pending request holds its slot only until hold_expires_at, then the slot is freed.
export async function expireStaleHolds(base44) {
  const now = Date.now();
  const rows = arr(await base44.asServiceRole.entities.Booking.filter({
    status: { $in: ['pending', 'awaiting_worker_acceptance'] },
  }));
  let expired = 0;
  for (const booking of rows) {
    if (!booking.hold_expires_at) continue;
    if (new Date(booking.hold_expires_at).getTime() >= now) continue;
    await base44.asServiceRole.entities.Booking.update(booking.id, { status: 'expired' });
    expired += 1;
  }
  return expired;
}

// A booking becomes confirmed only once the worker accepted and payment is settled.
export async function promotePaidBookings(base44, bookings) {
  const out = [];
  for (const booking of bookings) {
    if (booking.status === 'accepted' && booking.job_id) {
      const job = await base44.asServiceRole.entities.Job.get(booking.job_id).catch(() => null);
      if (job?.payment_status === 'paid') {
        out.push(await base44.asServiceRole.entities.Booking.update(booking.id, {
          status: 'confirmed',
          payment_status: 'paid',
          confirmed_at: new Date().toISOString(),
        }));
        continue;
      }
    }
    out.push(booking);
  }
  return out;
}