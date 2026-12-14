import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { notify, getSettings, getWorkerForUser } from '../../shared/gig.ts';
import {
  accessFor,
  applyProviderEvent,
  currentSubscription,
  ensureTrial,
  hasUsedTrial,
  isEnded,
} from '../../shared/subscriptions.ts';
import { getSubscription, stripeRequest } from '../../shared/stripe.ts';

const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));

// Membership lifecycle for customers and workers: trial, cancellation, reactivation, access state.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const action = body.action || 'status';
    const settings = await getSettings(base44);
    const ownerType = ['customer', 'worker'].includes(body.owner_type)
      ? body.owner_type
      : (user.account_type === 'worker' ? 'worker' : 'customer');

    if (action === 'status') {
      const subscription = await currentSubscription(base44, user.id);
      return Response.json({
        subscription,
        access: accessFor(subscription, settings, subscription?.owner_type || ownerType),
        settings,
        owner_type: subscription?.owner_type || ownerType,
        trial_used: await hasUsedTrial(base44, user),
      });
    }

    // Confirms a Stripe checkout with Stripe itself before granting anything.
    if (action === 'confirm_checkout') {
      const sessionId = String(body.session_id || '');
      if (!sessionId) return Response.json({ error: 'Missing checkout session' }, { status: 400 });
      const payments = arr(await base44.asServiceRole.entities.Payment.filter({ checkout_id: sessionId }));
      const payment = payments.find((p) => p.customer_id === user.id || p.worker_id === user.id);
      if (!payment) return Response.json({ error: 'Checkout not found for this account' }, { status: 404 });

      if (payment.status !== 'succeeded') {
        const session = await stripeRequest(`/checkout/sessions/${sessionId}`);
        const paid = session.status === 'complete' && ['paid', 'no_payment_required'].includes(session.payment_status);
        if (!paid) {
          const pending = await currentSubscription(base44, user.id);
          return Response.json({ ok: false, pending: true, access: accessFor(pending, settings, ownerType), settings });
        }
        const stripeSubscription = await getSubscription(session.subscription);
        const periodEnd = stripeSubscription?.current_period_end
          ? new Date(stripeSubscription.current_period_end * 1000).toISOString()
          : undefined;
        await applyProviderEvent(base44, {
          userId: user.id,
          userEmail: user.email,
          userName: user.full_name,
          ownerType: payment.worker_id === user.id ? 'worker' : 'customer',
          status: 'active',
          paymentStatus: 'succeeded',
          amount: Number(payment.amount) || 0,
          providerSubscriptionId: session.subscription || '',
          providerCustomerId: session.customer || '',
          checkoutId: session.id,
          provider: 'stripe',
          periodEnd,
        });
        await base44.asServiceRole.entities.Payment.update(payment.id, {
          status: 'succeeded',
          paid_at: new Date().toISOString(),
          payment_reference: session.subscription || session.id,
        });
      }

      const confirmed = await currentSubscription(base44, user.id);
      return Response.json({ ok: true, subscription: confirmed, access: accessFor(confirmed, settings, ownerType), settings });
    }

    if (settings.subscriptions_enabled === false) {
      return Response.json({ error: 'Subscriptions are currently disabled' }, { status: 400 });
    }

    if (action === 'ensure_trial' || action === 'start_trial') {
      if (ownerType === 'worker') {
        const worker = await getWorkerForUser(base44, user);
        if (!worker) return Response.json({ error: 'Create a worker profile first' }, { status: 400 });
        if (worker.account_status === 'suspended') {
          return Response.json({ error: 'Your worker account is suspended' }, { status: 403 });
        }
      }
      const result = await ensureTrial(base44, user, ownerType, settings);
      if (result.error) return Response.json({ error: result.error }, { status: result.status || 409 });
      return Response.json({
        ok: true,
        subscription: result.subscription,
        access: accessFor(result.subscription, settings, ownerType),
        settings,
      });
    }

    const current = await currentSubscription(base44, user.id);
    if (!current) return Response.json({ error: 'You do not have a membership yet' }, { status: 404 });

    if (action === 'cancel') {
      if (!['trialing', 'active', 'promo', 'past_due'].includes(current.status)) {
        return Response.json({ error: 'This membership is already cancelled' }, { status: 409 });
      }
      const reason = String(body.reason || '').slice(0, 500);
      const endsAt = current.status === 'trialing' ? current.trial_ends_at : current.current_period_end;
      const updated = await base44.asServiceRole.entities.Subscription.update(current.id, {
        cancel_at_period_end: true,
        cancellation_reason: reason,
        cancelled_at: new Date().toISOString(),
      });
      const until = endsAt ? new Date(endsAt).toLocaleDateString('en-US') : '';
      await notify(
        base44,
        user.id,
        'subscription_cancelled',
        'Membership cancelled',
        until
          ? `Your GIG membership is cancelled. You keep access until ${until} and will not be charged again.`
          : 'Your GIG membership is cancelled. You will not be charged again.',
        '/subscription',
        user.email,
      );
      return Response.json({ ok: true, subscription: updated, access: accessFor(updated, settings, ownerType) });
    }

    if (action === 'reactivate') {
      if (!current.cancel_at_period_end) {
        return Response.json({ error: 'This membership is not scheduled for cancellation' }, { status: 409 });
      }
      if (isEnded(current) || current.status === 'past_due') {
        return Response.json({ error: 'This membership has ended. Start a new plan to continue.' }, { status: 409 });
      }
      const updated = await base44.asServiceRole.entities.Subscription.update(current.id, {
        cancel_at_period_end: false,
        cancellation_reason: '',
        cancelled_at: null,
      });
      await notify(
        base44,
        user.id,
        'subscription_reactivated',
        'Membership reactivated',
        `Your GIG membership is active again and will renew on ${current.current_period_end ? new Date(current.current_period_end).toLocaleDateString('en-US') : 'its next billing date'}.`,
        '/subscription',
        user.email,
      );
      return Response.json({ ok: true, subscription: updated, access: accessFor(updated, settings, ownerType) });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}