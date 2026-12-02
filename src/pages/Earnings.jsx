import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Wallet, Loader2, CreditCard, ArrowUpRight, TrendingUp, Receipt, ShieldAlert } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import PageHead from '@/components/gig/PageHead';
import StatCard from '@/components/gig/StatCard';
import StatusBadge from '@/components/gig/StatusBadge';
import EmptyState from '@/components/gig/EmptyState';
import PenaltyList from '@/components/payments/PenaltyList';
import { launchCheckout } from '@/lib/checkout';
import { money, formatDate } from '@/lib/gig';

const arr = (x) => (Array.isArray(x) ? x : (x?.items || []));

export default function Earnings() {
  const { user } = useAuth();
  const [worker, setWorker] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [penalties, setPenalties] = useState([]);
  const [deposit, setDeposit] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    const p = await base44.entities.WorkerProfile.filter({ user_id: user.id });
    setWorker((p.items || [])[0] || null);
    const [j, po, pen] = await Promise.all([
      base44.entities.Job.filter({ assigned_worker_id: user.id }, { sort: '-created_date', limit: 100 }),
      base44.entities.Payout.filter({ worker_id: user.id }, { sort: '-created_date', limit: 100 }),
      base44.entities.Penalty.filter({ user_id: user.id }, { sort: '-created_date', limit: 100 }).catch(() => []),
    ]);
    setJobs(j.items || []);
    setPayouts(po.items || []);
    setPenalties(arr(pen));
    const dep = await base44.functions.invoke('paymentOps', { action: 'worker_deposit' }).catch(() => null);
    setDeposit(dep?.data && !dep.data.error ? dep.data : null);
    setLoading(false);
  };

  useEffect(() => { if (user) load(); }, [user]);

  const completed = jobs.filter((j) => ['completed', 'paid'].includes(j.status));
  const totalEarned = completed.reduce((s, j) => s + (Number(j.worker_earnings) || 0), 0);
  const paidOut = payouts.filter((p) => p.status === 'paid').reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const inFlight = payouts.filter((p) => ['requested', 'processing'].includes(p.status)).reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const available = Math.max(0, Math.round((totalEarned - paidOut - inFlight) * 100) / 100);
  const reliabilityPoints = penalties.filter((p) => p.penalty_type === 'reliability_points' && p.status !== 'waived')
    .reduce((s, p) => s + (Number(p.points) || 0), 0);

  const requestPayout = async () => {
    setBusy('payout');
    setError('');
    setMessage('');
    try {
      const res = await base44.functions.invoke('paymentOps', { action: 'request_payout' });
      if (res.data?.error) throw new Error(res.data.error);
      setMessage('Payout requested. GIG reviews it and sends the transfer to your payout account.');
      await load();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setBusy('');
    }
  };

  const payDeposit = async () => {
    setBusy('deposit');
    setError('');
    setMessage('');
    try {
      await launchCheckout(async () => {
        const res = await base44.functions.invoke('paymentOps', { action: 'create_worker_deposit' });
        if (res.data?.error) throw new Error(res.data.error);
        return res.data.url;
      });
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setBusy('');
    }
  };

  const checkDeposit = async () => {
    setBusy('check');
    setError('');
    setMessage('');
    try {
      const res = await base44.functions.invoke('paymentOps', { action: 'confirm_deposit' });
      setMessage(res.data?.confirmed ? 'Deposit confirmed.' : 'No settled deposit found yet.');
      await load();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setBusy('');
    }
  };

  if (loading) return <div className="h-64 animate-pulse rounded-xl bg-white" />;

  return (
    <div>
      <PageHead
        eyebrow="Earnings"
        title="Earnings & payouts"
        subtitle="Earnings are recorded when the customer's payment settles. Payouts are only marked paid once the provider confirms the transfer."
        actions={
          <button onClick={requestPayout} disabled={busy === 'payout' || available <= 0} className="inline-flex items-center gap-1.5 rounded-full bg-brand-orange px-4 py-2.5 text-[12.5px] font-semibold text-white disabled:opacity-50">
            {busy === 'payout' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wallet className="h-3.5 w-3.5" />} Request payout
          </button>
        }
      />

      {(message || error) && (
        <div className="mb-4 space-y-2">
          {message && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">{message}</p>}
          {error && <p className="rounded-lg bg-amber-50 px-3 py-2 text-[12px] text-amber-800">{error}</p>}
        </div>
      )}

      {deposit?.enabled && (
        <div className="mb-4 rounded-xl border border-black/10 bg-white p-4">
          <p className="flex items-center gap-2 text-[12.5px] font-semibold"><ShieldAlert className="h-3.5 w-3.5 text-brand-orange" /> Worker deposit {deposit.paid ? 'paid' : `due ${money(deposit.amount)}`}</p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-brand-ink/60">{deposit.terms || 'Deposit terms are being finalised.'}</p>
          <p className="mt-1 text-[10.5px] text-brand-ink/45">{deposit.refundable ? 'Refundable under the terms above.' : 'Non-refundable.'} A deposit is required before accepting new bookings.</p>
          {!deposit.paid && deposit.terms && (
            <div className="mt-2 flex gap-2">
              <button onClick={payDeposit} disabled={Boolean(busy)} className="rounded-full bg-brand-black px-3.5 py-2 text-[11px] font-semibold text-white disabled:opacity-60">
                {busy === 'deposit' ? 'Starting...' : `Pay ${money(deposit.amount)} deposit`}
              </button>
              <button onClick={checkDeposit} disabled={Boolean(busy)} className="rounded-full border border-black/15 px-3 py-2 text-[11px] font-semibold disabled:opacity-60">
                {busy === 'check' ? 'Checking...' : 'I paid'}
              </button>
            </div>
          )}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Lifetime earnings" value={money(totalEarned)} hint={`${completed.length} completed jobs`} icon={TrendingUp} accent />
        <StatCard label="Available to request" value={money(available)} hint="Settled job earnings" icon={Wallet} />
        <StatCard label="Paid out" value={money(paidOut)} hint="Confirmed transfers" icon={CreditCard} />
        <StatCard label="In progress" value={money(inFlight)} hint="Requested or processing" icon={Receipt} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
        <section className="rounded-xl border border-black/10 bg-white p-5">
          <p className="font-display text-[15px] font-extrabold">Job earnings</p>
          {completed.length === 0 ? (
            <div className="mt-3"><EmptyState compact icon={Wallet} title="No completed jobs yet" description="Earnings appear here once a customer approves your completed work." /></div>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[600px] text-left">
                <thead>
                  <tr className="border-b border-black/10 text-[10.5px] uppercase tracking-wider text-brand-ink/40">
                    <th className="pb-2 font-semibold">Job</th>
                    <th className="pb-2 font-semibold">Completed</th>
                    <th className="pb-2 font-semibold">Job total</th>
                    <th className="pb-2 font-semibold">Commission</th>
                    <th className="pb-2 font-semibold">Your earnings</th>
                    <th className="pb-2 font-semibold">Payment</th>
                  </tr>
                </thead>
                <tbody>
                  {completed.map((j) => (
                    <tr key={j.id} className="border-b border-black/5 text-[12.5px] last:border-0">
                      <td className="py-2.5"><Link to={`/jobs/${j.id}`} className="font-semibold hover:text-brand-orange">{j.title}</Link></td>
                      <td className="py-2.5 text-brand-ink/55">{formatDate(j.completed_at || j.updated_date)}</td>
                      <td className="py-2.5">{money(j.quoted_amount || j.budget)}</td>
                      <td className="py-2.5 text-brand-ink/55">{money(j.commission_amount)} ({j.commission_rate}%)</td>
                      <td className="py-2.5 font-semibold">{money(j.worker_earnings)}</td>
                      <td className="py-2.5"><StatusBadge status={j.payment_status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-5 border-t border-black/10 pt-4">
            <p className="font-display text-[14px] font-extrabold">Penalties &amp; reliability</p>
            <p className="mt-1 text-[11px] text-brand-ink/45">
              Reliability points: {reliabilityPoints}. Repeated cancellations can lead to account review.
            </p>
            <div className="mt-3">
              <PenaltyList penalties={penalties} empty="No penalties on record." />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-black/10 bg-white p-5">
          <p className="font-display text-[15px] font-extrabold">Payout history</p>
          <div className="mt-3 space-y-2">
            {payouts.length === 0 && <p className="text-[12px] text-brand-ink/45">No payouts requested yet.</p>}
            {payouts.map((p) => (
              <div key={p.id} className="rounded-lg border border-black/10 p-3">
                <div className="flex items-center justify-between">
                  <p className="text-[12.5px] font-semibold">{money(p.amount)}</p>
                  <StatusBadge status={p.status} />
                </div>
                <p className="mt-1 text-[10.5px] text-brand-ink/45">
                  Requested {formatDate(p.requested_date || p.created_date)}
                  {p.paid_date ? ` · paid ${formatDate(p.paid_date)}` : ''}
                  {p.stripe_transfer_id ? ` · ${p.stripe_transfer_id}` : ''}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-lg bg-brand-mist/60 p-3 text-[11px] leading-relaxed text-brand-ink/55">
            A payout stays open until the provider confirms the transfer. Instant settlement is not guaranteed.
          </div>
          <Link to="/worker-profile" className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand-orange">Subscription &amp; profile <ArrowUpRight className="h-3 w-3" /></Link>
        </section>
      </div>
    </div>
  );
}