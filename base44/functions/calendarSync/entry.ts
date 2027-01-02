import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const CONNECTOR_ID = '6b2481fe203d8e3ca6296a22';
const GOOGLE_API = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
const CONFIRMED = ['accepted', 'confirmed', 'on_the_way', 'in_progress', 'rescheduled'];

const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));

function eventBody(booking) {
  const start = new Date(booking.scheduled_start);
  const end = booking.scheduled_end
    ? new Date(booking.scheduled_end)
    : new Date(start.getTime() + (Number(booking.duration_hours) || 2) * 3600 * 1000);
  const place = [booking.address, booking.city, booking.state].filter(Boolean).join(', ');
  return {
    summary: `GIG: ${booking.job_title || booking.service_category || 'Booked service'}`,
    location: place || undefined,
    description: booking.description || 'Scheduled through GIG.',
    start: { dateTime: start.toISOString() },
    end: { dateTime: end.toISOString() },
  };
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const action = body.action || 'status';

    let accessToken = null;
    try {
      const connection = await base44.asServiceRole.connectors.getCurrentAppUserConnection(CONNECTOR_ID);
      accessToken = connection?.accessToken || null;
    } catch (e) {
      accessToken = null;
    }
    if (!accessToken) return Response.json({ connected: false });

    const [asCustomer, asWorker] = await Promise.all([
      arr(await base44.asServiceRole.entities.Booking.filter({ customer_id: user.id })),
      arr(await base44.asServiceRole.entities.Booking.filter({ worker_id: user.id })),
    ]);

    const now = Date.now();
    const bookings = [...asCustomer, ...asWorker]
      .filter((b, i, all) => all.findIndex((x) => x.id === b.id) === i)
      .filter((b) => CONFIRMED.includes(b.status) && b.scheduled_start && new Date(b.scheduled_start).getTime() >= now)
      .sort((a, b) => new Date(a.scheduled_start) - new Date(b.scheduled_start));

    const syncedRecords = arr(await base44.asServiceRole.entities.CalendarSyncEvent.filter({ user_id: user.id }));
    const syncedByBooking = new Map(syncedRecords.map((r) => [r.booking_id, r]));

    if (action !== 'sync') {
      return Response.json({
        connected: true,
        upcoming: bookings.length,
        synced: bookings.filter((b) => syncedByBooking.has(b.id)).length,
      });
    }

    // Reconcile events that already exist: move them when the booking is
    // rescheduled, and delete them when it is cancelled or no longer confirmed.
    const bookingById = new Map([...asCustomer, ...asWorker].map((b) => [b.id, b]));
    const activeIds = new Set(bookings.map((b) => b.id));
    let updated = 0;
    let removed = 0;

    for (const record of syncedRecords) {
      if (!record.google_event_id) continue;
      const eventUrl = `${GOOGLE_API}/${encodeURIComponent(record.google_event_id)}`;
      const booking = bookingById.get(record.booking_id);

      if (!activeIds.has(record.booking_id)) {
        const res = await fetch(eventUrl, { method: 'DELETE', headers: { Authorization: `Bearer ${accessToken}` } });
        if (res.status === 401 || res.status === 403) return Response.json({ connected: false });
        if (res.ok || res.status === 404 || res.status === 410) {
          await base44.asServiceRole.entities.CalendarSyncEvent.delete(record.id).catch(() => {});
          removed += 1;
        } else {
          console.error('calendarSync: Google delete failed', res.status, await res.text());
        }
        continue;
      }

      const moved = booking?.scheduled_start && record.starts_at
        && new Date(record.starts_at).getTime() !== new Date(booking.scheduled_start).getTime();
      if (!moved) continue;

      const res = await fetch(eventUrl, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(eventBody(booking)),
      });
      if (res.status === 401 || res.status === 403) return Response.json({ connected: false });
      if (!res.ok) {
        console.error('calendarSync: Google update failed', res.status, await res.text());
        continue;
      }
      await base44.asServiceRole.entities.CalendarSyncEvent.update(record.id, {
        starts_at: booking.scheduled_start,
        synced_at: new Date().toISOString(),
      });
      updated += 1;
    }

    let added = 0;
    for (const booking of bookings) {
      if (syncedByBooking.has(booking.id)) continue;
      const res = await fetch(GOOGLE_API, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(eventBody(booking)),
      });
      if (res.status === 401 || res.status === 403) {
        return Response.json({ connected: false });
      }
      if (!res.ok) {
        console.error('calendarSync: Google insert failed', res.status, await res.text());
        continue;
      }
      const created = await res.json();
      await base44.asServiceRole.entities.CalendarSyncEvent.create({
        user_id: user.id,
        booking_id: booking.id,
        job_id: booking.job_id,
        job_title: booking.job_title,
        calendar_id: 'primary',
        google_event_id: created.id,
        starts_at: booking.scheduled_start,
        synced_at: new Date().toISOString(),
      });
      syncedByBooking.set(booking.id, created);
      added += 1;
    }

    return Response.json({
      connected: true,
      upcoming: bookings.length,
      synced: bookings.filter((b) => syncedByBooking.has(b.id)).length,
      added,
      updated,
      removed,
    });
  } catch (error) {
    console.error('calendarSync error', error);
    return Response.json({ error: error.message || 'Calendar sync failed' }, { status: 500 });
  }
}