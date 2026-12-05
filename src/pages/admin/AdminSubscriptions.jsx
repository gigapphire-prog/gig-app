import { useEffect, useMemo, useState } from 'react';
import { Loader2, Users, HardHat, Sparkles, BadgeCheck, XCircle, AlertTriangle, TrendingUp, DollarSign } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PageHead from '@/components/gig/PageHead';
import StatusBadge from '@/components/gig/StatusBadge';
import { money, formatDate } from '@/lib/gig';

const arr = (x) => (Array.isArray(x) ? x : (x?.items || []));

const METRICS = [
  { key: 'customers', label: 'Customers subscribed', icon: Users, tone: 'text-blue-600 bg-blue-50' },
  { key: 'workers', label: 'Workers subscribed', icon: HardHat, tone: 'text-purple-600 bg-purple-50' },
  { key: 'trials', label: 'Active free trials', icon: Sparkles, tone: 'text-brand-orange bg-orange-50' },
  { key: 'paid', label: 'Active paid plans', icon: BadgeCheck, tone: 'text-emerald-600 bg-emerald-50' },
  { key: 'cancelled', label: 'Cancelled', icon: XCircle, tone: 'text-gray-600 bg-gray-100' },
  { key: 'failed', label: 'Failed payments', icon: AlertTriangle, tone: 'text-red-600 bg-red-50' },
  { key: 'mrr', label: 'Monthly recurring revenue', icon: DollarSign, tone: 'text-emerald-600 bg-emerald-50', currency: true },
  { key: 'conversion', label: 'Trial to paid conversion', icon: TrendingUp, tone: 'text-brand-black bg-brand-mist', percent: true },
];

export default function AdminSubscriptions() {
  const [subs, setSubs] = useState([]);
  const [payments, setPayments] = useState([]);
  const [price, setPrice] = useState(14.99);
  const [workerPrice, setWorkerPrice] = useState(20);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState('all');
  const [status, setStatus] = useState('all');

  useEffect(() => {
    const load = async () => {
      const [subscriptions, subscriptionPayments, settingsRows] = await Promise.all([
        base44.entities.Subscription.list('-created_date', 500).catch(() => []),
        base44.entities.Payment.filter({ purchase_type: 'subscription' }, { sort: '-created_date', limit: 200 }).catch(() => []),
        base44.entities.PlatformSettings.list('-created_date', 1).catch(() => []),
      ]);
      setSubs(arr(subscriptions));
      setPayments(arr(subscriptionPayments));
      setPrice(Number(arr(settingsRows)[0]?.subscription_price ?? 14.99));
      setWorkerPrice(Number(arr(settingsRows)[0]?.worker_license_price ?? 20));
      setLoading(false);
    };
    load();
  }, []);

  const metrics = useMemo(() => {
    const now = Date.now();
    const paidPlans = subs.filter((s) => ['active', 'promo'].includes(s.status));
    const trials = subs.filter((s) => s.status === 'trialing' && s.trial_ends_at && new Date(s.trial_ends_at).getTime() > now);
    const cancelled = subs.filter((s) => s.status === 'cancelled');
    const pastDue = subs.filter((s) => s.status === 'past_due');
    const funnel = paidPlans.length + trials.length + cancelled.length + pastDue.length;
    return {
      customers: paidPlans.filter((s) => s.owner_type !== 'worker').length,
      workers: paidPlans.filter((s) => s.owner_type === 'worker').length,
      trials: trials.length,
      paid: paidPlans.length,
      cancelled: cancelled.length,
      failed: payments.filter((p) => p.status === 'failed').length,
      // Each plan bills its own price, so revenue is the sum of the live plans, not a flat count.
      mrr: paidPlans.reduce((sum, s) => sum + Number(s.price || (s.owner_type === 'worker' ? workerPrice : price)), 0),
      conversion: funnel ? Math.round((paidPlans.length / funnel) * 100) : 0,
    };
  }, [subs, payments, price, workerPrice]);

  const rows = useMemo(() => subs.filter((s) => {
    if (role !== 'all' && (s.owner_type || 'customer') !== role) return false;
    if (status !== 'all' && s.status !== status) return false;
    return true;
  }), [subs, role, status]);

  if (loading) {
    return <div className="flex min-h-[50vh] items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-brand-orange" /></div>;
  }

  return (
    <div>
      <PageHead
        eyebrow="Subscriptions"
        title="Memberships"
        subtitle="Trial and paid membership health for customers and workers, with billing failures flagged."
        actions={
          <div className="flex gap-2">
            <select value={role} onChange={(e) => setRole(e.target.value)} className="h-9 rounded-lg border border-black/10 bg-white px-3 text-[12px]">
              <option value="all">All roles</option>
              <option value="customer">Customers</option>
              <option value="worker">Workers</option>
            </select>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="h-9 rounded-lg border border-black/10 bg-white px-3 text-[12px]">
              <option value="all">All statuses</option>
              <option value="trialing">Trialing</option>
              <option value="active">Active</option>
              <option value="past_due">Past due</option>
              <option value="cancelled">Cancelled</option>
              <option value="promo">Promo</option>
            </select>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {METRICS.map((m) => {
          const Icon = m.icon;
          const value = metrics[m.key];
          return (
            <div key={m.key} className="rounded-xl border border-black/10 bg-white p-4">
              <span className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${m.tone}`}>
                <Icon className="h-4 w-4" />
              </span>
              <p className="mt-3 font-display text-[22px] font-extrabold leading-none">
                {m.currency ? money(value) : m.percent ? `${value}%` : value}
              </p>
              <p className="mt-1 text-[11.5px] text-brand-ink/50">{m.label}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-5 overflow-hidden rounded-xl border border-black/10 bg-white">
        <div className="border-b border-black/5 px-4 py-3">
          <p className="text-[13px] font-semibold">Subscriptions ({rows.length})</p>
        </div>
        {rows.length === 0 ? (
          <p className="px-4 py-8 text-center text-[12.5px] text-brand-ink/50">No subscriptions match this filter.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead className="bg-brand-mist/60 text-[10.5px] uppercase tracking-wider text-brand-ink/45">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Member</th>
                  <th className="px-4 py-2.5 font-semibold">Role</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                  <th className="px-4 py-2.5 font-semibold">Trial ends</th>
                  <th className="px-4 py-2.5 font-semibold">Billing date</th>
                  <th className="px-4 py-2.5 font-semibold">Last payment</th>
                  <th className="px-4 py-2.5 font-semibold">Renewal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5 text-[12.5px]">
                {rows.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-2.5">
                      <p className="font-semibold">{s.user_name || s.user_email || 'Member'}</p>
                      <p className="text-[11px] text-brand-ink/45">{s.user_email || s.worker_email || '—'}</p>
                    </td>
                    <td className="px-4 py-2.5 capitalize">{s.owner_type || 'customer'}</td>
                    <td className="px-4 py-2.5"><StatusBadge status={s.status} /></td>
                    <td className="px-4 py-2.5">{s.trial_ends_at ? formatDate(s.trial_ends_at) : '—'}</td>
                    <td className="px-4 py-2.5">{s.current_period_end ? formatDate(s.current_period_end) : '—'}</td>
                    <td className="px-4 py-2.5">
                      {s.last_payment_amount ? money(s.last_payment_amount) : '—'}
                      {s.last_payment_status ? <span className="ml-1.5 text-[10.5px] uppercase tracking-wide text-brand-ink/40">{s.last_payment_status}</span> : null}
                    </td>
                    <td className="px-4 py-2.5">{s.cancel_at_period_end ? 'Cancels at period end' : 'Auto-renews'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {metrics.failed > 0 && (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-[13px] font-semibold text-red-800">Failed membership payments</p>
          <div className="mt-2 space-y-1.5">
            {payments.filter((p) => p.status === 'failed').slice(0, 8).map((p) => (
              <p key={p.id} className="text-[12px] text-red-700">
                {p.customer_email || p.worker_email || 'Member'} · {money(p.amount)} · {formatDate(p.created_date)}
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}