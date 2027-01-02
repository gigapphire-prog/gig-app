// Browser return path: confirms a checkout the customer just finished.
// Fulfilment rules live in shared/paymentGrants so the scheduled sweep applies
// exactly the same logic when the customer never comes back.
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.78';
import { readPurchase, grantPayment } from '../../shared/paymentGrants.ts';

const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));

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
      results.push({ id: payment.id, status: await grantPayment(base44, payment, purchase) });
    }

    return Response.json({
      results,
      confirmed: results.filter((r) => r.status === 'granted').length,
      pending: results.filter((r) => r.status === 'pending').length,
    });
  } catch (error) {
    if (error.status === 429) {
      const { headers } = error.originalError?.response ?? error.response ?? error;
      return Response.json({ error: error.message }, { status: 429, headers: { 'Retry-After': headers?.get?.('retry-after') ?? '60' } });
    }
    return Response.json({ error: error.message }, { status: 500 });
  }
}