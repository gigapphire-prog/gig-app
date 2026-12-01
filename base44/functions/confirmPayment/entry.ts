import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { notify } from '../../shared/gig.ts';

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
    await notify(base44, job.customer_id, 'payment_processed', 'Payment confirmed', `Your payment for "${job.title}" was confirmed.`, `/jobs/${job.id}`);
    await notify(base44, job.assigned_worker_id, 'payment_processed', 'Job paid', `"${job.title}" was paid. Your earnings are recorded on the job.`, `/earnings`);
  }
  return 'granted';
}

async function grantSubscription(base44, payment) {
  if (payment.status === 'succeeded') return 'already_granted';
  await base44.asServiceRole.entities.Payment.update(payment.id, {
    status: 'succeeded',
    paid_at: new Date().toISOString(),
    payment_reference: '',
  });

  const existing = await base44.asServiceRole.entities.Subscription.filter({ worker_id: payment.worker_id });
  const list = arr(existing);
  const periodEnd = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
  if (list.length) {
    await base44.asServiceRole.entities.Subscription.update(list[0].id, {
      status: 'active',
      price: Number(payment.amount) || list[0].price,
      current_period_end: periodEnd,
    });
  } else {
    await base44.asServiceRole.entities.Subscription.create({
      worker_id: payment.worker_id,
      worker_email: payment.worker_email,
      plan: 'GIG Worker Monthly',
      price: Number(payment.amount) || 0,
      status: 'active',
      current_period_end: periodEnd,
    });
  }

  const profiles = await base44.asServiceRole.entities.WorkerProfile.filter({ user_id: payment.worker_id });
  const worker = arr(profiles)[0];
  if (worker) {
    await base44.asServiceRole.entities.WorkerProfile.update(worker.id, { subscription_status: 'active' });
  }
  await notify(base44, payment.worker_id, 'subscription_active', 'Subscription active', 'Your GIG worker subscription is active for the next billing period.', '/worker-profile');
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