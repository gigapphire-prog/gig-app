import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Wallet, Loader2, CreditCard, ArrowUpRight, TrendingUp, Receipt } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import PageHead from '@/components/gig/PageHead';
import StatCard from '@/components/gig/StatCard';
import StatusBadge from '@/components/gig/StatusBadge';
import EmptyState from '@/components/gig/EmptyState';
import { money, formatDate } from '@/lib/gig';

export default function Earnings() {
  const { user } = useAuth();
  const [worker, setWorker] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    const p = await base44.entities.WorkerProfile.filter({ user_id: user.id });
    const profile = (p.items || [])[0] || null;
    setWorker(profile);
    const [j, po] = await Promise.all([
      base44.entities.Job.filter({ assigned_worker_id: user.id }, { sort: '-created_date', limit: 100 }),
      base44.entities.Payout.filter({ worker_id: user.id }, { sort: '-created_date', limit: 100 }),
    ]);
    setJobs(j.items || []);
    setPayouts(po.items || []);
    setLoading(false);
  };

  useEffect(() => { if (user) load(); }, [user]);

  const completed = jobs.filter((j) => ['completed', 'paid'].includes(j.status));
  const totalEarned = completed.reduce((s, j) => s + (Number(j.worker_earnings) || 0), 0);
  const paidOut = payouts.filter((p) => p.status === 'paid').reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const inFlight = payouts.filter((p) => ['requested', 'processing'].includes(p.status)).reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const available = Math.max(0, Math.round((totalEarned - paidOut - inFlight) * 100) / 100);

  const requestPayout = async () => {
    setBusy('payout');
    setError('');
    setMessage('');
    try {
      if (available <= 0) throw new Error('No eligible earnings to request yet.');
      await base44.entities.Payout.create({
        worker_id: user.id,
        worker_email: user.email,
        worker_name: worker?.full_name || user.full_name,
        amount: available,
        status: 'requested',
        requested_date: new Date().toISOString(),
        job_ids: completed.filter((j) => j.status === 'paid').map((j) => j.id),
        note: 'Payout requested by worker',
      });
      setMessage('Payout requested. GIG administration will process it to your connected account.');
      await load();
    } catch (e) {
      setError(e.message || 'Could not request a payout');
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
        subtitle="Job earnings are recorded when the customer approves the work. Payouts go to your connected account."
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

      <div className="mb-4 rounded-xl border border-black/10 bg-white p-4">
        <p className="text-[12.5px] font-semibold">How payouts work</p>
        <p className="mt-0.5 text-[11.5px] leading-relaxed text-brand-ink/55">
          Job payments are collected by Base44 Payments. Request a payout once your completed work is approved; GIG reviews the
          request and sends the transfer to your payout details.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Lifetime earnings" value={money(totalEarned)} hint={`${completed.length} completed jobs`} icon={TrendingUp} accent />
        <StatCard label="Available to request" value={money(available)} hint="Approved job earnings" icon={Wallet} />
        <StatCard label="Paid out" value={money(paidOut)} hint="Transferred to your account" icon={CreditCard} />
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
                <p className="mt-1 text-[10.5px] text-brand-ink/45">Requested {formatDate(p.requested_date || p.created_date)}{p.paid_date ? ` · paid ${formatDate(p.paid_date)}` : ''}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-lg bg-brand-mist/60 p-3 text-[11px] leading-relaxed text-brand-ink/55">
            Payout timing depends on GIG review and your bank. Instant bank settlement is not guaranteed.
          </div>
          <Link to="/worker-profile" className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand-orange">Subscription & profile <ArrowUpRight className="h-3 w-3" /></Link>
        </section>
      </div>
    </div>
  );
}