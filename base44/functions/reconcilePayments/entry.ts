// Scheduled reconciliation: settles checkouts the customer never returned from.
// Runs as an administrator; safe to run repeatedly because fulfilment checks the
// provider's own paid status and skips anything already succeeded.
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.78';
import { sweepPendingPayments } from '../../shared/paymentGrants.ts';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const results = await sweepPendingPayments(base44, { olderThanMinutes: 5, limit: 100 });
    const granted = results.filter((r) => r.status === 'granted').length;
    console.log(`reconcilePayments: checked ${results.length}, granted ${granted}`);
    return Response.json({ checked: results.length, granted, results });
  } catch (error) {
    console.error('reconcilePayments failed', error?.message);
    if (error.status === 429) {
      const { headers } = error.originalError?.response ?? error.response ?? error;
      return Response.json({ error: error.message }, { status: 429, headers: { 'Retry-After': headers?.get?.('retry-after') ?? '60' } });
    }
    return Response.json({ error: error.message }, { status: 500 });
  }
}