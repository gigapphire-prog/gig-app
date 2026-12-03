import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { notify } from '../../shared/gig.ts';
import { syncProfile } from '../../shared/subscriptions.ts';

const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));
const HOUR = 3600 * 1000;

async function setProfileSubscription(base44, sub, status) {
  const userId = sub.user_id || sub.worker_id;
  const ownerType = sub.owner_type || (sub.worker_id ? 'worker' : 'customer');
  await syncProfile(base44, userId, ownerType, status);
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
      const userId = sub.user_id || sub.worker_id;
      const end = sub.trial_ends_at ? new Date(sub.trial_ends_at).getTime() : 0;
      if (!end) continue;
      if (end <= now) {
        const endedStatus = sub.cancel_at_period_end ? 'cancelled' : 'past_due';
        await base44.asServiceRole.entities.Subscription.update(sub.id, { status: endedStatus });
        await setProfileSubscription(base44, sub, endedStatus);
        await notify(
          base44,
          userId,
          'subscription_trial_ended',
          'Your free trial ended',
          sub.cancel_at_period_end
            ? 'Your GIG trial ended and the membership is cancelled. No charge was made. You can restart a plan any time.'
            : 'Your GIG free trial has ended. Add a payment method on your membership page to keep using GIG features. Your account and information are kept.',
          '/subscription',
          sub.user_email || sub.worker_email,
        );
        results.trialsExpired += 1;
        continue;
      }
      if (end - now <= 24 * HOUR && !sub.trial_reminder_sent) {
        await base44.asServiceRole.entities.Subscription.update(sub.id, { trial_reminder_sent: true });
        await notify(
          base44,
          userId,
          'subscription_trial_ending',
          'Your free trial ends tomorrow',
          `Your GIG trial ends on ${new Date(end).toLocaleDateString('en-US')}. After that it renews at $${Number(sub.price || 14.99).toFixed(2)}/month unless you cancel.`,
          '/subscription',
          sub.user_email || sub.worker_email,
          {
            name: 'TrialEnding',
            variables: {
              first_name: String(sub.user_name || '').split(' ')[0] || 'there',
              trial_end: new Date(end).toLocaleDateString('en-US'),
              plan_price: `$${Number(sub.price || 14.99).toFixed(2)}`,
            },
          },
        );
      }
    }

    const actives = arr(await base44.asServiceRole.entities.Subscription.filter({ status: 'active' }));
    for (const sub of actives) {
      const userId = sub.user_id || sub.worker_id;
      const end = sub.current_period_end ? new Date(sub.current_period_end).getTime() : 0;
      if (!end) continue;
      if (end <= now) {
        const endedStatus = sub.cancel_at_period_end ? 'cancelled' : 'past_due';
        await base44.asServiceRole.entities.Subscription.update(sub.id, { status: endedStatus });
        await setProfileSubscription(base44, sub, endedStatus);
        await notify(
          base44,
          userId,
          'subscription_past_due',
          sub.cancel_at_period_end ? 'Membership ended' : 'Membership payment due',
          sub.cancel_at_period_end
            ? 'Your cancelled GIG membership has ended. No further charges were made.'
            : 'Your GIG membership period ended and the renewal payment was not confirmed. Update your payment method to restore access.',
          '/subscription',
          sub.user_email || sub.worker_email,
        );
        results.subscriptionsLapsed += 1;
        continue;
      }
      if (end - now <= 3 * 24 * HOUR && !sub.renewal_reminder_sent) {
        await base44.asServiceRole.entities.Subscription.update(sub.id, { renewal_reminder_sent: true });
        await notify(
          base44,
          userId,
          'subscription_renewal_upcoming',
          'Membership renews soon',
          `Your GIG membership renews on ${new Date(end).toLocaleDateString('en-US')} for $${Number(sub.price || 14.99).toFixed(2)}. Cancel any time before then to avoid the charge.`,
          '/subscription',
          sub.user_email || sub.worker_email,
        );
      }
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