import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { notify } from '../../shared/gig.ts';
import { applyProviderEvent } from '../../shared/subscriptions.ts';

const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));

async function readPurchase(base44, checkoutId) {
  const res = await base44.asServiceRole.payments.listPurchases({ checkout_id: checkoutId });
  const data = res?.items ? res : (res?.data || res);
  const items = Array.isArray(data) ? data : (data?.items || []);
  return items[0] || null;
}

async function grantJobPayment(base44, payment, purchase) {
  if (payment.status === 'succeeded') return 'already_granted';
  const updated = await base44.asServiceRole.entities.Payment.update(payment.id, {
    status: 'succeeded',
    paid_at: new Date().toISOString(),
    payment_reference: purchase?.payment_id || '',
  });

  const existingCommission = await base44.asServiceRole.entities.Commission.filter({ job_id: payment.job_id });
  if (!arr(existingCommission).length) {
    await base44.asServiceRole.entities.Commission.create({
      job_id: payment.job_id,
      payment_id: payment.id,
      worker_id: payment.worker_id || '',
      rate: Number(payment.commission_rate) || 0,
      amount: Number(payment.commission_amount) || 0,
      status: 'recorded',
    });
  }

  const job = await base44.asServiceRole.entities.Job.get(payment.job_id).catch(() => null);
  if (job) {
    await base44.asServiceRole.entities.Job.update(job.id, {
      status: 'paid',
      payment_status: 'paid',
      customer_approved: true,
    });
    await notify(base44, job.customer_id, 'payment_processed', 'Payment confirmed', `Your payment for "${job.title}" was confirmed.`, `/jobs/${job.id}`, job.customer_email, {
      name: 'PaymentReceipt',
      variables: {
        first_name: String(job.customer_name || '').split(' ')[0] || 'there',
        job_title: job.title,
        amount: `$${Number(job.quoted_amount || 0).toFixed(2)}`,
        paid_on: new Date().toLocaleDateString('en-US'),
        reference: String(job.id || '').slice(-8).toUpperCase(),
      },
    });
    await notify(base44, job.assigned_worker_id, 'payment_processed', 'Job paid', `"${job.title}" was paid. Your earnings are recorded on the job.`, `/earnings`);
  }
  return 'granted';
}

async function grantSubscription(base44, payment, purchase) {
  if (payment.status === 'succeeded') return 'already_granted';
  const userId = payment.customer_id || payment.worker_id;
  const user = await base44.asServiceRole.entities.User.get(userId).catch(() => null);
  const ownerType = user?.account_type === 'worker' ? 'worker' : 'customer';
  // Idempotent: applyProviderEvent only advances the billing period, it never charges again.
  await applyProviderEvent(base44, {
    userId,
    userEmail: payment.customer_email || payment.worker_email,
    userName: user?.full_name || '',
    ownerType,
    status: 'active',
    paymentStatus: 'succeeded',
    paymentReference: purchase?.payment_id || payment.payment_reference || '',
    amount: Number(payment.amount) || 0,
    providerSubscriptionId: purchase?.subscription_id || '',
    providerCustomerId: purchase?.customer_id || '',
    checkoutId: payment.checkout_id || '',
    provider: 'base44_payments',
  });
  await base44.asServiceRole.entities.Payment.update(payment.id, {
    status: 'succeeded',
    paid_at: new Date().toISOString(),
    payment_reference: purchase?.payment_id || payment.payment_reference || '',
  });
  return 'granted';
}

// Deposits are recorded against the booking and never create commission.
async function grantDeposit(base44, payment, purchase) {
  if (payment.status === 'succeeded') return 'already_granted';
  await base44.asServiceRole.entities.Payment.update(payment.id, {
    status: 'succeeded',
    paid_at: new Date().toISOString(),
    payment_reference: purchase?.payment_id || '',
  });
  if (payment.booking_id) {
    await base44.asServiceRole.entities.Booking.update(payment.booking_id, { deposit_status: 'paid' }).catch(() => {});
  }
  await notify(base44, payment.customer_id, 'deposit_paid', 'Deposit received',
    `Your deposit of $${(Number(payment.amount) || 0).toFixed(2)} for "${payment.job_title || 'your booking'}" is paid and recorded.`, '/payments', payment.customer_email);
  await notify(base44, payment.worker_id, 'deposit_paid', 'Deposit received',
    `The customer paid the $${(Number(payment.amount) || 0).toFixed(2)} deposit for "${payment.job_title || 'a booking'}".`, '/schedule', payment.worker_email);
  return 'granted';
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const results = [];

    let pending = [];
    if (body.checkout_id) {
      const rows = await base44.asServiceRole.entities.Payment.filter({ checkout_id: body.checkout_id });
      pending = arr(rows);
    } else if (body.job_id) {
      const rows = await base44.asServiceRole.entities.Payment.filter({ job_id: body.job_id, status: { $in: ['pending', 'processing'] } });
      pending = arr(rows);
    } else {
      const rows = await base44.asServiceRole.entities.Payment.filter({ customer_id: user.id, status: { $in: ['pending', 'processing'] } });
      pending = arr(rows);
    }

    for (const payment of pending) {
      if (user.role !== 'admin' && payment.customer_id !== user.id && payment.worker_id !== user.id) continue;
      if (!payment.checkout_id) continue;
      if (payment.status === 'succeeded') {
        results.push({ id: payment.id, status: 'already_granted' });
        continue;
      }
      const purchase = await readPurchase(base44, payment.checkout_id);
      if (!purchase) {
        results.push({ id: payment.id, status: 'not_found' });
        continue;
      }
      if (purchase.status !== 'paid') {
        results.push({ id: payment.id, status: purchase.status || 'pending' });
        continue;
      }
      const granted = payment.purchase_type === 'subscription'
        ? await grantSubscription(base44, payment)
        : ['deposit', 'worker_deposit'].includes(payment.purchase_type)
          ? await grantDeposit(base44, payment, purchase)
          : await grantJobPayment(base44, payment, purchase);
      results.push({ id: payment.id, status: granted });
    }

    return Response.json({
      results,
      confirmed: results.filter((r) => r.status === 'granted').length,
      pending: results.filter((r) => r.status === 'pending').length,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}