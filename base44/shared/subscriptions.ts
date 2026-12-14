// GIG membership plans: one $14.99 monthly plan per role, 3-day free trial,
// separate subscription records for customers and workers.
import { notify } from './gig.ts';

export const PLAN_PRICE = 14.99;
export const WORKER_PLAN_PRICE = 20;
export const TRIAL_DAYS = 3;
const DAY = 24 * 3600 * 1000;

const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));

// Two separate plans: workers who take licensed work, and customers who hire for it.
export function planFor(ownerType) {
  return ownerType === 'worker' ? 'Worker Licensed Professional' : 'Customer Licensed Services';
}

export function priceFor(ownerType, settings) {
  return ownerType === 'worker'
    ? Number(settings?.worker_license_price ?? WORKER_PLAN_PRICE)
    : Number(settings?.subscription_price ?? PLAN_PRICE);
}

export function addMonth(from = new Date()) {
  const d = new Date(from);
  d.setMonth(d.getMonth() + 1);
  return d;
}

export function accessFor(subscription, settings, ownerType = 'customer') {
  const price = priceFor(subscription?.owner_type || ownerType, settings);
  const none = {
    state: 'none',
    allowed: false,
    label: 'No membership',
    message: 'Licensed services need a membership. General labor is always free, so you can keep working and hiring there.',
    price,
  };
  if (!subscription) return none;
  const now = Date.now();
  const trialEnd = subscription.trial_ends_at ? new Date(subscription.trial_ends_at).getTime() : 0;
  const periodEnd = subscription.current_period_end ? new Date(subscription.current_period_end).getTime() : 0;

  if (subscription.status === 'trialing') {
    if (trialEnd && trialEnd > now) {
      const daysLeft = Math.max(1, Math.ceil((trialEnd - now) / DAY));
      return {
        state: 'trial',
        allowed: true,
        label: 'Free trial',
        message: subscription.cancel_at_period_end
          ? `Cancelled. You keep free access for ${daysLeft} more day${daysLeft === 1 ? '' : 's'} and will not be charged.`
          : `Free trial active. ${daysLeft} day${daysLeft === 1 ? '' : 's'} left, then $${price.toFixed(2)}/month.`,
        daysLeft,
        endsAt: subscription.trial_ends_at,
        cancelAtPeriodEnd: Boolean(subscription.cancel_at_period_end),
        price,
      };
    }
    return {
      state: 'trial_ended',
      allowed: false,
      label: 'Trial ended',
      message: subscription.cancel_at_period_end
        ? 'Your trial ended and the membership was cancelled. No charge was made.'
        : `Your trial ended. Add a payment method to keep your GIG ${subscription.owner_type || ''} features.`.replace('  ', ' '),
      endsAt: subscription.trial_ends_at,
      price,
    };
  }

  if (subscription.status === 'active' || subscription.status === 'promo') {
    if (periodEnd && periodEnd <= now) {
      return {
        state: 'past_due',
        allowed: false,
        label: 'Payment due',
        message: 'Your billing period ended and the renewal has not been confirmed. Update your payment method to restore access.',
        endsAt: subscription.current_period_end,
        price,
      };
    }
    return {
      state: 'active',
      allowed: true,
      label: subscription.status === 'promo' ? 'Promotional access' : 'Active membership',
      message: subscription.cancel_at_period_end
        ? 'Cancelled. You keep access until the end of the current billing period and will not be charged again.'
        : `Active membership. Renews ${subscription.current_period_end ? new Date(subscription.current_period_end).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'monthly'} for $${price.toFixed(2)}.`,
      endsAt: subscription.current_period_end,
      cancelAtPeriodEnd: Boolean(subscription.cancel_at_period_end),
      price,
    };
  }

  if (subscription.status === 'past_due') {
    return {
      state: 'past_due',
      allowed: false,
      label: 'Payment failed',
      message: 'We could not charge your payment method. Update it to restore access. Your account and history are kept.',
      endsAt: subscription.current_period_end,
      price,
    };
  }

  return {
    state: 'cancelled',
    allowed: false,
    label: 'Cancelled',
    message: 'Your membership is cancelled. You can restart it at any time.',
    endsAt: subscription.current_period_end || subscription.trial_ends_at,
    price,
  };
}

export async function listSubscriptions(base44, userId) {
  if (!userId) return [];
  const rows = await base44.asServiceRole.entities.Subscription.filter({ user_id: userId });
  const list = arr(rows);
  return list.sort((a, b) => new Date(b.created_date || 0) - new Date(a.created_date || 0));
}

// The subscription that governs the user right now: a live plan first, otherwise the most recent one.
export async function currentSubscription(base44, userId) {
  const list = await listSubscriptions(base44, userId);
  const live = list.find((s) => ['trialing', 'active', 'promo'].includes(s.status) && !isEnded(s));
  if (live) return live;
  const due = list.find((s) => s.status === 'past_due');
  if (due) return due;
  return list[0] || null;
}

export function isEnded(subscription) {
  const now = Date.now();
  if (subscription?.status === 'trialing') {
    return Boolean(subscription.trial_ends_at) && new Date(subscription.trial_ends_at).getTime() <= now;
  }
  if (['active', 'promo'].includes(subscription?.status)) {
    return Boolean(subscription.current_period_end) && new Date(subscription.current_period_end).getTime() <= now;
  }
  return false;
}

export async function syncProfile(base44, userId, ownerType, status) {
  if (!userId) return;
  try {
    if (ownerType === 'worker') {
      const worker = arr(await base44.asServiceRole.entities.WorkerProfile.filter({ user_id: userId }))[0];
      if (worker) await base44.asServiceRole.entities.WorkerProfile.update(worker.id, { subscription_status: status });
    } else {
      const customer = arr(await base44.asServiceRole.entities.CustomerProfile.filter({ user_id: userId }))[0];
      if (customer) await base44.asServiceRole.entities.CustomerProfile.update(customer.id, { subscription_status: status });
    }
  } catch (e) {
    // profile status is a convenience mirror; never break the subscription flow
  }
}

// The trial is recorded against the person, not against one membership record,
// so a cancelled plan or a deleted subscription cannot unlock a second trial.
export async function trialRecordFor(base44, userId) {
  if (!userId) return null;
  const rows = arr(await base44.asServiceRole.entities.TrialRecord.filter({ user_id: userId }));
  return rows[0] || null;
}

// True once this person has ever started a GIG trial, for either plan.
export async function hasUsedTrial(base44, user) {
  if (!user?.id) return false;
  if (await trialRecordFor(base44, user.id)) return true;
  if (user.email) {
    const byEmail = arr(await base44.asServiceRole.entities.TrialRecord.filter({ user_email: user.email }));
    if (byEmail.length) return true;
    const subByEmail = arr(await base44.asServiceRole.entities.Subscription.filter({ user_email: user.email }));
    if (subByEmail.some((s) => s.trial_started_at || s.trial_used)) return true;
  }
  const subs = await listSubscriptions(base44, user.id);
  return subs.some((s) => s.trial_started_at || s.trial_used);
}

// One free trial per person across the whole platform.
export async function ensureTrial(base44, user, ownerType, settings) {
  const trialDays = Number(settings?.trial_days || TRIAL_DAYS);
  if (!trialDays || trialDays <= 0) return { error: 'Free trials are not available right now', status: 400 };

  const existing = await listSubscriptions(base44, user.id);
  const live = existing.find((s) => ['trialing', 'active', 'promo'].includes(s.status) && !isEnded(s));
  if (live) return { subscription: live, existing: true };

  if (await hasUsedTrial(base44, user)) {
    return { error: 'The free trial has already been used on this account', status: 409 };
  }

  const now = new Date();
  const trialEnd = new Date(now.getTime() + trialDays * DAY);
  const subscription = await base44.asServiceRole.entities.Subscription.create({
    user_id: user.id,
    user_email: user.email,
    user_name: user.full_name || '',
    owner_type: ownerType,
    worker_id: ownerType === 'worker' ? user.id : '',
    worker_email: ownerType === 'worker' ? user.email : '',
    plan: planFor(ownerType),
    price: priceFor(ownerType, settings),
    status: 'trialing',
    trial_started_at: now.toISOString(),
    trial_ends_at: trialEnd.toISOString(),
    trial_used: true,
    trial_reminder_sent: false,
    cancel_at_period_end: false,
  });
  // Permanent per-person trial ledger; it outlives the membership record.
  try {
    await base44.asServiceRole.entities.TrialRecord.create({
      user_id: user.id,
      user_email: user.email || '',
      owner_type: ownerType,
      started_at: now.toISOString(),
      ends_at: trialEnd.toISOString(),
      subscription_id: subscription.id,
    });
  } catch (e) {
    console.error('ensureTrial: could not record trial ledger', e?.message);
  }
  await syncProfile(base44, user.id, ownerType, 'trialing');
  await notify(
    base44,
    user.id,
    'subscription_trial_started',
    'Your free trial is active',
    `Your ${trialDays}-day GIG ${ownerType} trial runs until ${trialEnd.toLocaleDateString('en-US')}. After that it renews at $${priceFor(ownerType, settings).toFixed(2)}/month unless you cancel.`,
    '/subscription',
    user.email,
  );
  return { subscription };
}

// Applies a provider event (payment success, failure, cancellation, renewal) idempotently.
export async function applyProviderEvent(base44, event) {
  const userId = event.userId;
  if (!userId) return null;
  const ownerType = event.ownerType || 'customer';
  const existing = await currentSubscription(base44, userId);
  const now = new Date();
  const periodEnd = event.periodEnd ? new Date(event.periodEnd) : addMonth(now);
  const paymentStatus = event.paymentStatus || '';
  const status = event.status || (paymentStatus === 'failed' ? 'past_due' : 'active');

  const patch = {
    status,
    owner_type: ownerType,
    last_payment_status: paymentStatus || existing?.last_payment_status || 'succeeded',
    last_payment_at: paymentStatus ? now.toISOString() : existing?.last_payment_at,
    last_payment_amount: event.amount ?? existing?.last_payment_amount,
    stripe_customer_id: event.providerCustomerId || existing?.stripe_customer_id || '',
    stripe_subscription_id: event.providerSubscriptionId || existing?.stripe_subscription_id || '',
    provider: event.provider || existing?.provider || '',
    checkout_id: event.checkoutId || existing?.checkout_id || '',
  };
  if (status === 'active') {
    patch.current_period_start = existing?.current_period_end && new Date(existing.current_period_end) > now ? existing.current_period_end : now.toISOString();
    patch.current_period_end = periodEnd.toISOString();
    patch.cancel_at_period_end = false;
    patch.cancelled_at = null;
    patch.cancellation_reason = '';
    patch.renewal_reminder_sent = false;
    patch.trial_used = true;
  }

  let subscription;
  if (existing) {
    subscription = await base44.asServiceRole.entities.Subscription.update(existing.id, patch);
  } else {
    subscription = await base44.asServiceRole.entities.Subscription.create({
      ...patch,
      user_id: userId,
      user_email: event.userEmail || '',
      user_name: event.userName || '',
      worker_id: ownerType === 'worker' ? userId : '',
      worker_email: ownerType === 'worker' ? (event.userEmail || '') : '',
      plan: planFor(ownerType),
      price: Number(event.amount || PLAN_PRICE),
      trial_used: true,
    });
  }

  await syncProfile(base44, userId, ownerType, status);

  if (status === 'active' && paymentStatus === 'succeeded') {
    await notify(
      base44,
      userId,
      'subscription_payment_succeeded',
      'Membership payment received',
      `Your GIG ${ownerType} membership is active. Next billing date: ${periodEnd.toLocaleDateString('en-US')}.`,
      '/subscription',
      event.userEmail,
    );
  }
  if (paymentStatus === 'failed' || status === 'past_due') {
    await notify(
      base44,
      userId,
      'subscription_payment_failed',
      'Membership payment failed',
      'We could not charge your payment method. Update it from your membership page to restore access. Your account and information are safe.',
      '/subscription',
      event.userEmail,
    );
  }
  if (status === 'cancelled') {
    await notify(
      base44,
      userId,
      'subscription_cancelled',
      'Membership cancelled',
      'Your GIG membership is cancelled. You will not be charged again. Your account and history are kept.',
      '/subscription',
      event.userEmail,
    );
  }
  return subscription;
}