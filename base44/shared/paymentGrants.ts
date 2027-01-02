// Shared payment fulfilment, used by the browser confirmation path and the
// server-side reconciliation sweep so both apply exactly the same rules.
import { notify } from './gig.ts';
import { applyProviderEvent } from './subscriptions.ts';

const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));

export async function readPurchase(base44, checkoutId) {
  const res = await base44.asServiceRole.payments.listPurchases({ checkout_id: checkoutId });
  const data = res?.items ? res : (res?.data || res);
  const items = Array.isArray(data) ? data : (data?.items || []);
  return items[0] || null;
}

async function grantJobPayment(base44, payment, purchase) {
  if (payment.status === 'succeeded') return 'already_granted';
  await base44.asServiceRole.entities.Payment.update(payment.id, {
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
    // Payment state only: completion approval stays with the hirer.
    await base44.asServiceRole.entities.Job.update(job.id, { payment_status: 'paid' });
    await notify(base44, job.customer_id, 'payment_processed', 'Payment confirmed', `Your payment for "${job.title}" was confirmed.`, `/jobs/${job.id}`, job.customer_email, {
      name: 'PaymentReceipt',
      variables: {
        first_name: String(job.customer_name || '').split(' ')[0] || 'there',
        job_title: job.title,
        amount: `$${Number(payment.amount || job.quoted_amount || 0).toFixed(2)}`,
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

export async function grantPayment(base44, payment, purchase) {
  if (payment.purchase_type === 'subscription') return grantSubscription(base44, payment, purchase);
  if (['deposit', 'worker_deposit'].includes(payment.purchase_type)) return grantDeposit(base44, payment, purchase);
  return grantJobPayment(base44, payment, purchase);
}

// Settles anything the browser never came back to confirm. A payment is only
// granted when the provider itself reports the checkout as paid.
export async function sweepPendingPayments(base44, { olderThanMinutes = 5, limit = 100 } = {}) {
  const cutoff = Date.now() - olderThanMinutes * 60000;
  const rows = arr(await base44.asServiceRole.entities.Payment.filter(
    { status: { $in: ['pending', 'processing'] } },
    { sort: 'created_date', limit },
  ));
  const results = [];
  for (const payment of rows) {
    if (!payment.checkout_id) continue;
    if (payment.status === 'voided') continue;
    const created = payment.created_date ? new Date(payment.created_date).getTime() : 0;
    if (created && created > cutoff) continue;
    const purchase = await readPurchase(base44, payment.checkout_id);
    if (!purchase || purchase.status !== 'paid') {
      results.push({ id: payment.id, status: purchase?.status || 'pending' });
      continue;
    }
    results.push({ id: payment.id, status: await grantPayment(base44, payment, purchase) });
  }
  return results;
}