import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users, HardHat, ClipboardList, BadgeCheck, Wallet, AlertTriangle, CreditCard,
  CheckCircle2, ArrowUpRight, Clock, TrendingUp,
} from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PageHead from '@/components/gig/PageHead';
import StatCard from '@/components/gig/StatCard';
import ComplianceSummaryCard from '@/components/admin/ComplianceSummaryCard';
import StatusBadge from '@/components/gig/StatusBadge';
import { money, formatDate } from '@/lib/gig';

const arr = (x) => (Array.isArray(x) ? x : (x?.items || []));

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const [users, workers, jobs, payments, commissions, payouts, disputes, subs] = await Promise.all([
        base44.entities.User.list().catch(() => []),
        base44.entities.WorkerProfile.list('-created_date', 500).catch(() => []),
        base44.entities.Job.list('-created_date', 500).catch(() => []),
        base44.entities.Payment.list('-created_date', 500).catch(() => []),
        base44.entities.Commission.list('-created_date', 500).catch(() => []),
        base44.entities.Payout.list('-created_date', 500).catch(() => []),
        base44.entities.Dispute.list('-created_date', 200).catch(() => []),
        base44.entities.Subscription.list('-created_date', 200).catch(() => []),
      ]);
      setData({
        users: arr(users), workers: arr(workers), jobs: arr(jobs), payments: arr(payments),
        commissions: arr(commissions), payouts: arr(payouts), disputes: arr(disputes), subs: arr(subs),
      });
      setLoading(false);
    };
    load();
  }, []);

  if (loading) {
    return <div className="space-y-4"><div className="h-24 animate-pulse rounded-xl bg-white" /><div className="h-64 animate-pulse rounded-xl bg-white" /></div>;
  }

  const { users, workers, jobs, payments, commissions, payouts, disputes, subs } = data;
  const customers = users.filter((u) => u.account_type !== 'worker' && u.role !== 'admin');
  const activeJobs = jobs.filter((j) => !['completed', 'paid', 'cancelled'].includes(j.status));
  const completedJobs = jobs.filter((j) => ['completed', 'paid'].includes(j.status));
  const volume = payments.filter((p) => p.status === 'succeeded').reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const commissionRevenue = commissions.reduce((s, c) => s + (Number(c.amount) || 0), 0);
  const pendingPayouts = payouts.filter((p) => ['requested', 'processing'].includes(p.status));
  const pendingVerifications = workers.filter((w) => w.verification_status === 'pending');
  const openDisputes = disputes.filter((d) => ['open', 'investigating'].includes(d.status));

  return (
    <div>
      <PageHead
        eyebrow="Administrator"
        title="Platform overview"
        subtitle="Marketplace health, verification queue and financial records across GIG."
        actions={
          <>
            <Link to="/admin/verifications" className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-4 py-2.5 text-[12.5px] font-semibold"><BadgeCheck className="h-3.5 w-3.5" /> Verification queue</Link>
            <Link to="/admin/settings" className="rounded-full bg-brand-orange px-4 py-2.5 text-[12.5px] font-semibold text-white">Platform settings</Link>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Registered customers" value={customers.length} hint={`${users.length} total users`} icon={Users} accent />
        <StatCard label="Registered workers" value={workers.length} hint={`${workers.filter((w) => w.verification_status === 'approved').length} approved`} icon={HardHat} />
        <StatCard label="Pending verification" value={pendingVerifications.length} hint="Awaiting review" icon={Clock} />
        <StatCard label="Active jobs" value={activeJobs.length} hint={`${completedJobs.length} completed`} icon={ClipboardList} />
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Payment volume" value={money(volume)} hint="Successful payments" icon={CreditCard} />
        <StatCard label="Commission revenue" value={money(commissionRevenue)} hint="Recorded on completed jobs" icon={TrendingUp} />
        <StatCard label="Pending payouts" value={money(pendingPayouts.reduce((s, p) => s + (Number(p.amount) || 0), 0))} hint={`${pendingPayouts.length} requests`} icon={Wallet} />
        <StatCard label="Open disputes" value={openDisputes.length} hint="Needs review" icon={AlertTriangle} />
      </div>

      <ComplianceSummaryCard />

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.4fr_0.6fr]">
        <section className="rounded-xl border border-black/10 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="font-display text-[15px] font-extrabold">Recent jobs</p>
            <Link to="/admin/jobs" className="text-[11.5px] font-semibold text-brand-orange">All jobs</Link>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left">
              <thead>
                <tr className="border-b border-black/10 text-[10.5px] uppercase tracking-wider text-brand-ink/40">
                  <th className="pb-2 font-semibold">Job</th>
                  <th className="pb-2 font-semibold">Customer</th>
                  <th className="pb-2 font-semibold">Worker</th>
                  <th className="pb-2 font-semibold">Total</th>
                  <th className="pb-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {jobs.slice(0, 7).map((j) => (
                  <tr key={j.id} className="border-b border-black/5 text-[12.5px] last:border-0">
                    <td className="py-2.5"><Link to={`/jobs/${j.id}`} className="font-semibold hover:text-brand-orange">{j.title}</Link><p className="text-[10.5px] text-brand-ink/40">{j.trade} · {formatDate(j.created_date)}</p></td>
                    <td className="py-2.5 text-brand-ink/55">{j.customer_name || '—'}</td>
                    <td className="py-2.5 text-brand-ink/55">{j.assigned_worker_name || 'Unassigned'}</td>
                    <td className="py-2.5 font-semibold">{money(j.quoted_amount || j.budget)}</td>
                    <td className="py-2.5"><StatusBadge status={j.status} /></td>
                  </tr>
                ))}
                {jobs.length === 0 && <tr><td colSpan={5} className="py-8 text-center text-[12.5px] text-brand-ink/40">No jobs posted yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>

        <div className="space-y-4">
          <section className="rounded-xl border border-black/10 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="font-display text-[15px] font-extrabold">Verification queue</p>
              <Link to="/admin/verifications" className="text-[11.5px] font-semibold text-brand-orange">Review</Link>
            </div>
            <div className="mt-3 space-y-2">
              {pendingVerifications.length === 0 && <p className="text-[12px] text-brand-ink/45">No pending applications.</p>}
              {pendingVerifications.slice(0, 5).map((w) => (
                <div key={w.id} className="flex items-center justify-between gap-2 rounded-lg border border-black/10 p-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-semibold">{w.full_name}</p>
                    <p className="text-[10.5px] text-brand-ink/45">{(w.trades || []).join(', ') || 'Trades not set'}</p>
                  </div>
                  <StatusBadge status={w.verification_status} />
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl bg-brand-black p-5 text-white">
            <p className="eyebrow text-[9.5px] text-white/40">Subscriptions</p>
            <p className="mt-2 font-display text-2xl font-black">{subs.filter((s) => s.status === 'active').length}</p>
            <p className="text-[11.5px] text-white/50">active worker subscriptions</p>
            <div className="mt-3 space-y-1.5 border-t border-white/10 pt-3 text-[11.5px]">
              <div className="flex justify-between"><span className="text-white/50">Cancelled jobs</span><span>{jobs.filter((j) => j.status === 'cancelled').length}</span></div>
              <div className="flex justify-between"><span className="text-white/50">Disputes</span><span>{disputes.length}</span></div>
              <div className="flex justify-between"><span className="text-white/50">Approved workers</span><span>{workers.filter((w) => w.verification_status === 'approved').length}</span></div>
            </div>
            <Link to="/admin/payments" className="mt-4 inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand-orange">Financial records <ArrowUpRight className="h-3 w-3" /></Link>
          </section>

          <section className="rounded-xl border border-black/10 bg-white p-5">
            <p className="flex items-center gap-2 font-display text-[15px] font-extrabold"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Quick links</p>
            <div className="mt-2 space-y-1.5 text-[12px]">
              {[['User management', '/admin/users'], ['Payment management', '/admin/payments'], ['Dispute management', '/admin/disputes'], ['Trades & service areas', '/admin/trades']].map(([label, to]) => (
                <Link key={to} to={to} className="flex items-center justify-between rounded-lg border border-black/10 px-3 py-2 font-medium hover:border-brand-orange/40 hover:text-brand-orange">
                  {label} <ArrowUpRight className="h-3 w-3 text-brand-ink/30" />
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}