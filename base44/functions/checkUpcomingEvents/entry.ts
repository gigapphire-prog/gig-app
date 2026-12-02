import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { notify } from '../../shared/gig.ts';

const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));
const HOUR = 3600 * 1000;

async function setWorkerSubscription(base44, userId, status) {
  const worker = arr(await base44.asServiceRole.entities.WorkerProfile.filter({ user_id: userId }))[0];
  if (worker) await base44.asServiceRole.entities.WorkerProfile.update(worker.id, { subscription_status: status }).catch(() => {});
  return worker;
}

// Marketplace maintenance sweep, run by an administrator: trial and billing-period
// expiry plus 24-hour booking reminders. Safe to run repeatedly.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const results = { trialsExpired: 0, subscriptionsLapsed: 0, remindersSent: 0 };
    const now = Date.now();

    const trials = arr(await base44.asServiceRole.entities.Subscription.filter({ status: 'trialing' }));
    for (const sub of trials) {
      const end = sub.trial_ends_at ? new Date(sub.trial_ends_at).getTime() : 0;
      if (!end || end > now) continue;
      await base44.asServiceRole.entities.Subscription.update(sub.id, { status: 'past_due' });
      await setWorkerSubscription(base44, sub.worker_id, 'past_due');
      await notify(
        base44,
        sub.worker_id,
        'subscription_trial_ended',
        'Your free trial ended',
        'Your GIG worker trial has ended. Subscribe to keep the 0% commission rate on jobs you take.',
        '/worker-profile',
        sub.worker_email,
      );
      results.trialsExpired += 1;
    }

    const actives = arr(await base44.asServiceRole.entities.Subscription.filter({ status: 'active' }));
    for (const sub of actives) {
      const end = sub.current_period_end ? new Date(sub.current_period_end).getTime() : 0;
      if (!end || end > now) continue;
      await base44.asServiceRole.entities.Subscription.update(sub.id, { status: 'past_due' });
      await setWorkerSubscription(base44, sub.worker_id, 'past_due');
      await notify(
        base44,
        sub.worker_id,
        'subscription_past_due',
        'Subscription payment due',
        'Your GIG worker subscription period has ended. Renew to keep the 0% commission rate.',
        '/worker-profile',
        sub.worker_email,
      );
      results.subscriptionsLapsed += 1;
    }

    const bookings = arr(await base44.asServiceRole.entities.Booking.filter({ status: 'confirmed' }));
    for (const booking of bookings) {
      const start = booking.scheduled_start ? new Date(booking.scheduled_start).getTime() : 0;
      if (!start || start < now || start > now + 24 * HOUR) continue;
      const sent = arr(await base44.asServiceRole.entities.Notification.filter({ user_id: booking.customer_id, type: 'booking_reminder' }));
      if (sent.some((n) => String(n.link || '').includes(booking.job_id))) continue;
      const when = new Date(booking.scheduled_start).toLocaleString('en-US');
      await notify(base44, booking.customer_id, 'booking_reminder', 'Upcoming booking', `Reminder: "${booking.job_title}" starts ${when}.`, `/jobs/${booking.job_id}`, booking.customer_email);
      await notify(base44, booking.worker_id, 'booking_reminder', 'Upcoming job', `Reminder: "${booking.job_title}" starts ${when}.`, `/jobs/${booking.job_id}`, booking.worker_email);
      results.remindersSent += 1;
    }

    return Response.json({ ok: true, ...results });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}