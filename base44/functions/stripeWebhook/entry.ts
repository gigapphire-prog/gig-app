// Stripe webhook: the only authoritative source for membership payment state.
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { applyProviderEvent, syncProfile } from '../../shared/subscriptions.ts';
import { notify, notifyAdmins } from '../../shared/gig.ts';
import { getSubscription, verifyStripeSignature } from '../../shared/stripe.ts';

const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));

const STATUS_MAP = {
  active: 'active',
  trialing: 'trialing',
  past_due: 'past_due',
  unpaid: 'past_due',
  incomplete: 'past_due',
  incomplete_expired: 'cancelled',
  paused: 'past_due',
  canceled: 'cancelled',
};

// A Base44 merchant self-test charge is not a customer order.
const isSelfTest = (object) => object?.metadata?.base44_test_checkout === 'true';

async function grantFromSession(base44, session) {
  if (isSelfTest(session)) return 'self_test_skipped';
  if (!['paid', 'no_payment_required'].includes(session.payment_status)) return 'unpaid';

  const payment = arr(await base44.asServiceRole.entities.Payment.filter({ checkout_id: session.id }))[0];
  const userId = payment?.customer_id || payment?.worker_id || session.metadata?.gig_user_id || session.client_reference_id;
  if (!userId) return 'no_user';
  if (payment?.status === 'succeeded') return 'already_granted';

  const ownerType = payment?.worker_id
    ? 'worker'
    : (session.metadata?.gig_owner_type || 'customer');

  let periodEnd;
  if (session.subscription) {
    const stripeSubscription = await getSubscription(session.subscription);
    if (stripeSubscription?.current_period_end) {
      periodEnd = new Date(stripeSubscription.current_period_end * 1000).toISOString();
    }
  }

  await applyProviderEvent(base44, {
    userId,
    userEmail: payment?.customer_email || payment?.worker_email || session.customer_details?.email || '',
    ownerType,
    status: 'active',
    paymentStatus: 'succeeded',
    amount: Number(payment?.amount ?? (session.amount_total || 0) / 100),
    providerSubscriptionId: session.subscription || '',
    providerCustomerId: session.customer || '',
    checkoutId: session.id,
    provider: 'stripe',
    periodEnd,
  });

  if (payment) {
    await base44.asServiceRole.entities.Payment.update(payment.id, {
      status: 'succeeded',
      paid_at: new Date().toISOString(),
      payment_reference: session.subscription || session.id,
    });
  }
  return 'granted';
}

async function syncStripeSubscription(base44, stripeSubscription, { paymentFailed = false } = {}) {
  const rows = arr(await base44.asServiceRole.entities.Subscription.filter({ stripe_subscription_id: stripeSubscription.id }));
  const record = rows[0];
  if (!record) return 'no_record';

  const status = paymentFailed ? 'past_due' : (STATUS_MAP[stripeSubscription.status] || record.status);
  const periodEnd = stripeSubscription.current_period_end
    ? new Date(stripeSubscription.current_period_end * 1000).toISOString()
    : record.current_period_end;

  const patch = {
    status,
    current_period_end: periodEnd,
    cancel_at_period_end: Boolean(stripeSubscription.cancel_at_period_end),
  };
  if (status === 'active') {
    patch.last_payment_status = 'succeeded';
    patch.last_payment_at = new Date().toISOString();
    patch.renewal_reminder_sent = false;
  }
  if (status === 'past_due') patch.last_payment_status = 'failed';

  await base44.asServiceRole.entities.Subscription.update(record.id, patch);
  await syncProfile(base44, record.user_id, record.owner_type, status);

  if (status !== record.status) {
    const messages = {
      active: ['Membership active', 'Your GIG membership payment went through and your plan is active.'],
      past_due: ['Membership payment failed', 'We could not charge your payment method. Update it from your membership page to restore access. Your account and information are kept.'],
      cancelled: ['Membership ended', 'Your GIG membership has ended and you will not be charged again. Your account and history are kept.'],
      trialing: ['Membership trial active', 'Your GIG membership trial is active.'],
    };
    const [title, body] = messages[status] || ['Membership updated', 'Your GIG membership status changed.'];
    await notify(base44, record.user_id, `subscription_${status}`, title, body, '/subscription', record.user_email);
  }
  return status;
}

// Provider-side chargebacks. Matched to our payment by the payment intent or
// charge reference, recorded once per dispute id, and surfaced to administrators.
async function recordStripeDispute(base44, dispute, isNew) {
  if (!dispute?.id) return 'ignored';
  const refs = [dispute.payment_intent, dispute.charge].filter(Boolean);
  const byRef = refs.length
    ? arr(await base44.asServiceRole.entities.Payment.filter({ payment_reference: { $in: refs } }))[0]
    : null;
  const existing = arr(await base44.asServiceRole.entities.Payment.filter({ provider_dispute_id: dispute.id }))[0];
  const payment = existing || byRef;
  const disputeStatus = dispute.status || 'under_review';

  if (payment) {
    const patch = { provider_dispute_id: dispute.id, dispute_status: disputeStatus };
    if (['needs_response', 'under_review', 'warning_needs_response', 'warning_under_review'].includes(disputeStatus)) {
      patch.status = 'disputed';
    }
    await base44.asServiceRole.entities.Payment.update(payment.id, patch);
  }

  if (isNew) {
    await notifyAdmins(base44, 'admin_stripe_dispute', 'Chargeback opened',
      `Stripe opened a ${dispute.reason || 'payment'} dispute for $${((Number(dispute.amount) || 0) / 100).toFixed(2)}${payment?.job_title ? ` on "${payment.job_title}"` : ''}. Respond in Stripe before the evidence deadline.`,
      '/admin/payments');
  }
  return payment ? `dispute_${disputeStatus}` : `dispute_${disputeStatus}_unmatched`;
}

export default async function (req) {
  try {
    const raw = await req.text();
    const signature = req.headers.get('stripe-signature');
    const signingSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET');
    if (!signingSecret) {
      console.error('stripeWebhook: STRIPE_WEBHOOK_SECRET is not set');
      return Response.json({ error: 'Webhook not configured' }, { status: 500 });
    }
    const valid = await verifyStripeSignature(raw, signature, signingSecret);
    if (!valid) {
      console.error('stripeWebhook: signature verification failed');
      return Response.json({ error: 'Invalid signature' }, { status: 400 });
    }

    const event = JSON.parse(raw || '{}');
    const base44 = createClientFromRequest(req);
    const object = event?.data?.object || {};
    let result = 'ignored';

    switch (event.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded':
        result = await grantFromSession(base44, object);
        break;
      case 'invoice.paid':
      case 'invoice.payment_succeeded': {
        if (object.subscription) {
          const stripeSubscription = await getSubscription(object.subscription);
          if (stripeSubscription) result = await syncStripeSubscription(base44, stripeSubscription);
        }
        break;
      }
      case 'invoice.payment_failed': {
        if (object.subscription) {
          const stripeSubscription = await getSubscription(object.subscription);
          if (stripeSubscription) result = await syncStripeSubscription(base44, stripeSubscription, { paymentFailed: true });
        }
        break;
      }
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
        if (!isSelfTest(object)) result = await syncStripeSubscription(base44, object);
        break;
      case 'charge.dispute.created':
        result = await recordStripeDispute(base44, object, true);
        break;
      case 'charge.dispute.updated':
      case 'charge.dispute.closed':
        result = await recordStripeDispute(base44, object, false);
        break;
      default:
        break;
    }

    return Response.json({ received: true, type: event.type, result });
  } catch (error) {
    console.error('stripeWebhook failed', error?.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}