import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, ShieldCheck, Wallet, ArrowUpRight, Receipt } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import PageHead from '@/components/gig/PageHead';
import StatCard from '@/components/gig/StatCard';
import StatusBadge from '@/components/gig/StatusBadge';
import EmptyState from '@/components/gig/EmptyState';
import { money, formatDate } from '@/lib/gig';

export default function Payments() {
  const { user } = useAuth();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const query = user.account_type === 'worker' && user.role !== 'admin' ? { worker_id: user.id } : { customer_id: user.id };
      const p = await base44.entities.Payment.filter(query, { sort: '-created_date', limit: 100 });
      setPayments(p.items || []);
      setLoading(false);
    };
    load();
  }, [user]);

  const checkPending = async () => {
    setChecking(true);
    try {
      await base44.functions.invoke('confirmPayment', {});
      const query = user.account_type === 'worker' && user.role !== 'admin' ? { worker_id: user.id } : { customer_id: user.id };
      const page = await base44.entities.Payment.filter(query, { sort: '-created_date', limit: 100 });
      setPayments(page.items || []);
    } finally {
      setChecking(false);
    }
  };

  const succeeded = payments.filter((p) => p.status === 'succeeded');
  const pending = payments.filter((p) => ['pending', 'processing', 'authorized'].includes(p.status));
  const total = succeeded.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  return (
    <div>
      <PageHead
        eyebrow="Payments"
        title="Payments & receipts"
        subtitle="Every job payment, refund and status change is recorded against its job."
      />

      <div className="mb-5 flex flex-col justify-between gap-3 rounded-xl border border-black/10 bg-white p-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-[12.5px] font-semibold">Checkout is handled by Base44 Payments</p>
          <p className="mt-0.5 text-[11.5px] leading-relaxed text-brand-ink/55">
            Card details are collected by the payment provider. If you just paid and the status has not updated, check the payment again.
          </p>
        </div>
        <button onClick={checkPending} disabled={checking} className="shrink-0 rounded-full bg-brand-black px-4 py-2.5 text-[12px] font-semibold text-white disabled:opacity-60">
          {checking ? 'Checking...' : 'Check payment status'}
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Total paid" value={money(total)} hint="Successful job payments" icon={Wallet} accent />
        <StatCard label="In progress" value={pending.length} hint="Pending or processing" icon={CreditCard} />
        <StatCard label="Transactions" value={payments.length} hint="All payment records" icon={Receipt} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.4fr_0.6fr]">
        <div className="rounded-xl border border-black/10 bg-white p-5">
          <p className="font-display text-[15px] font-extrabold">Payment history</p>
          {loading ? (
            <div className="mt-4 h-32 animate-pulse rounded-lg bg-brand-mist" />
          ) : payments.length === 0 ? (
            <div className="mt-4">
              <EmptyState compact icon={Receipt} title="No payments yet" description="Payments appear here when a booking is paid through Base44 Payments." />
            </div>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[620px] text-left">
                <thead>
                  <tr className="border-b border-black/10 text-[10.5px] uppercase tracking-wider text-brand-ink/40">
                    <th className="pb-2 font-semibold">Job</th>
                    <th className="pb-2 font-semibold">Date</th>
                    <th className="pb-2 font-semibold">Amount</th>
                    <th className="pb-2 font-semibold">Commission</th>
                    <th className="pb-2 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id} className="border-b border-black/5 text-[12.5px] last:border-0">
                      <td className="py-2.5"><Link to={`/jobs/${p.job_id}`} className="font-semibold hover:text-brand-orange">{p.job_title || 'Job payment'}</Link></td>
                      <td className="py-2.5 text-brand-ink/55">{formatDate(p.created_date)}</td>
                      <td className="py-2.5 font-semibold">{money(p.amount)}</td>
                      <td className="py-2.5 text-brand-ink/55">{money(p.commission_amount)}</td>
                      <td className="py-2.5"><StatusBadge status={p.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-black/10 bg-white p-5">
            <p className="flex items-center gap-2 font-display text-[15px] font-extrabold"><ShieldCheck className="h-4 w-4 text-brand-orange" /> Payment method</p>
            <p className="mt-2 text-[12px] leading-relaxed text-brand-ink/55">
              Card details are collected on the Base44 Payments checkout page and never stored in the GIG database.
            </p>
            <div className="mt-3 rounded-lg bg-brand-mist/60 px-3 py-2 text-[11.5px] text-brand-ink/60">
              You'll be redirected to a secure checkout to complete each job payment.
            </div>
          </div>

          <div className="rounded-xl bg-brand-black p-5 text-white">
            <p className="eyebrow text-[9.5px] text-white/40">Same-day payment</p>
            <p className="mt-2 text-[12.5px] leading-relaxed text-white/60">
              GIG records payment as soon as the provider confirms it. Payout timing to a worker's connected account depends on
              the payment provider and account status — instant bank settlement is not guaranteed.
            </p>
            <Link to="/my-jobs" className="mt-4 inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand-orange">Go to my jobs <ArrowUpRight className="h-3 w-3" /></Link>
          </div>
        </div>
      </div>
    </div>
  );
}