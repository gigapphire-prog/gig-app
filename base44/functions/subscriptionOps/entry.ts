import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { notify, getSettings, getWorkerForUser } from '../../shared/gig.ts';

const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));

// Worker subscription lifecycle: free trial, cancellation, and status sync.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const action = body.action;
    const settings = await getSettings(base44);
    const worker = await getWorkerForUser(base44, user);

    if (action === 'status') {
      if (!worker) return Response.json({ subscription: null, settings });
      const subs = arr(await base44.asServiceRole.entities.Subscription.filter({ worker_id: user.id }));
      let current = subs.find((s) => ['active', 'trialing', 'promo', 'past_due'].includes(s.status)) || subs[0] || null;
      // Lazy trial expiry so status is correct even between maintenance sweeps.
      if (current && current.status === 'trialing' && current.trial_ends_at && new Date(current.trial_ends_at).getTime() < Date.now()) {
        current = await base44.asServiceRole.entities.Subscription.update(current.id, { status: 'past_due' });
        await base44.asServiceRole.entities.WorkerProfile.update(worker.id, { subscription_status: 'past_due' });
      }
      return Response.json({ subscription: current, settings, worker_status: worker.subscription_status });
    }

    if (!worker) return Response.json({ error: 'Create a worker profile first' }, { status: 400 });
    if (worker.account_status === 'suspended') return Response.json({ error: 'Your worker account is suspended' }, { status: 403 });
    if (settings.subscriptions_enabled === false) return Response.json({ error: 'Subscriptions are currently disabled' }, { status: 400 });

    const existing = arr(await base44.asServiceRole.entities.Subscription.filter({ worker_id: user.id }));

    if (action === 'start_trial') {
      const trialDays = Number(settings.trial_days || 3);
      if (!trialDays || trialDays <= 0) return Response.json({ error: 'Free trials are not available right now' }, { status: 400 });
      if (existing.some((s) => ['active', 'trialing', 'promo'].includes(s.status))) {
        return Response.json({ error: 'You already have an active plan or trial' }, { status: 409 });
      }
      if (existing.some((s) => s.trial_started_at)) {
        return Response.json({ error: 'The free trial has already been used on this account' }, { status: 409 });
      }
      const now = new Date();
      const trialEnd = new Date(now.getTime() + trialDays * 24 * 3600 * 1000);
      const subscription = await base44.asServiceRole.entities.Subscription.create({
        worker_id: user.id,
        worker_email: user.email,
        plan: 'GIG Worker Monthly',
        price: Number(settings.subscription_price || 14.99),
        status: 'trialing',
        trial_started_at: now.toISOString(),
        trial_ends_at: trialEnd.toISOString(),
      });
      await base44.asServiceRole.entities.WorkerProfile.update(worker.id, { subscription_status: 'trialing' });
      await notify(
        base44,
        user.id,
        'subscription_trial_started',
        'Free trial started',
        `Your ${trialDays}-day GIG worker trial is active until ${trialEnd.toLocaleDateString('en-US')}. Commission is 0% on jobs you take during the trial.`,
        '/worker-profile',
        user.email,
      );
      return Response.json({ ok: true, subscription, trial_days: trialDays });
    }

    if (action === 'cancel') {
      const current = existing.find((s) => ['active', 'trialing', 'promo', 'past_due'].includes(s.status));
      if (!current) return Response.json({ error: 'You do not have an active subscription' }, { status: 404 });
      const updated = await base44.asServiceRole.entities.Subscription.update(current.id, {
        status: 'cancelled',
        cancel_at_period_end: true,
        cancelled_at: new Date().toISOString(),
      });
      await base44.asServiceRole.entities.WorkerProfile.update(worker.id, { subscription_status: 'cancelled' });
      await notify(
        base44,
        user.id,
        'subscription_cancelled',
        'Subscription cancelled',
        'Your GIG worker subscription has been cancelled. Commission returns to the standard platform rate on new bookings.',
        '/worker-profile',
        user.email,
      );
      return Response.json({ ok: true, subscription: updated });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}