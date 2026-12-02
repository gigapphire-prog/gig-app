import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, Wallet, RotateCcw, Receipt, TrendingUp, Gavel } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PageHead from '@/components/gig/PageHead';
import StatusBadge from '@/components/gig/StatusBadge';
import StatCard from '@/components/gig/StatCard';
import EmptyState from '@/components/gig/EmptyState';
import RefundReviewPanel from '@/components/admin/RefundReviewPanel';
import PayoutReviewPanel from '@/components/admin/PayoutReviewPanel';
import RevenueSummaryPanel from '@/components/admin/RevenueSummaryPanel';
import PenaltyList from '@/components/payments/PenaltyList';
import { money, formatDate } from '@/lib/gig';

const arr = (x) => (Array.isArray(x) ? x : (x?.items || []));
const TABS = [
  ['payments', 'Payments'],
  ['refunds', 'Refund review'],
  ['payouts', 'Payouts'],
  ['penalties', 'Penalties'],
  ['revenue', 'Revenue'],
  ['commissions', 'Commissions'],
];

export default function AdminPayments() {
  const [payments, setPayments] = useState([]);
  const [commissions, setCommissions] = useState([]);
  const [penalties, setPenalties] = useState([]);
  const [refunds, setRefunds] = useState([]);
  const [tab, setTab] = useState('payments');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [adjust, setAdjust] = useState({ email: '', amount: '', points: '', reason: '' });

  const load = async () => {
    const [p, c, pen, r] = await Promise.all([
      base44.entities.Payment.list('-created_date', 300).catch(() => []),
      base44.entities.Commission.list('-created_date', 300).catch(() => []),
      base44.entities.Penalty.list('-created_date', 300).catch(() => []),
      base44.entities.Refund.list('-created_date', 200).catch(() => []),
    ]);
    setPayments(arr(p));
    setCommissions(arr(c));
    setPenalties(arr(pen));
    setRefunds(arr(r));
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const submitAdjustment = async () => {
    if (!adjust.email || !adjust.reason) {
      setError('A user email and a reason are required for a manual adjustment');
      return;
    }
    setBusy('adjust');
    setError('');
    setMessage('');
    try {
      const users = await base44.entities.User.filter({ email: adjust.email });
      const target = arr(users)[0];
      if (!target) throw new Error('No app user with that email');
      const res = await base44.functions.invoke('paymentOps', {
        action: 'manual_adjustment',
        user_id: target.id,
        user_email: target.email,
        user_role: target.account_type === 'worker' ? 'worker' : 'customer',
        amount: Number(adjust.amount) || 0,
        points: Number(adjust.points) || 0,
        reason: adjust.reason,
      });
      if (res.data?.error) throw new Error(res.data.error);
      setMessage('Manual adjustment recorded with an audit entry.');
      setAdjust({ email: '', amount: '', points: '', reason: '' });
      await load();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setBusy('');
    }
  };

  const waivePenalty = async (penalty) => {
    setBusy(penalty.id);
    setError('');
    try {
      const res = await base44.functions.invoke('paymentOps', { action: 'review_penalty', penalty_id: penalty.id, status: 'waived', notes: 'Waived by administrator' });
      if (res.data?.error) throw new Error(res.data.error);
      setMessage('Penalty waived and audited.');
      await load();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setBusy('');
    }
  };

  const settled = payments.filter((p) => ['succeeded', 'partially_refunded', 'refunded'].includes(p.status));
  const volume = settled.reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const commissionTotal = commissions.reduce((s, c) => s + (Number(c.amount) || 0), 0);
  const openRefunds = refunds.filter((r) => ['requested', 'approved'].includes(r.status));
  const failed = payments.filter((p) => p.status === 'failed');

  return (
    <div>
      <PageHead eyebrow="Financial management" title="Payments, refunds & payouts" subtitle="Deposits, cancellation fees, refunds, commission and worker payouts, all recorded against the booking." />

      {(message || error) && (
        <div className="mb-4 space-y-2">
          {message && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">{message}</p>}
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Payment volume" value={money(volume)} hint={`${settled.length} settled payments`} icon={CreditCard} accent />
        <StatCard label="Commission revenue" value={money(commissionTotal)} hint="Recorded commission" icon={Receipt} />
        <StatCard label="Refunds to review" value={openRefunds.length} hint={`${money(openRefunds.reduce((s, r) => s + (Number(r.amount) || 0), 0))} requested`} icon={RotateCcw} />
        <StatCard label="Failed payments" value={failed.length} hint="Needs follow-up" icon={Wallet} />
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {TABS.map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} className={`rounded-full px-3.5 py-2 text-[11.5px] font-semibold ${tab === key ? 'bg-brand-black text-white' : 'border border-black/10 bg-white text-brand-ink/60'}`}>{label}</button>
        ))}
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-black/10 bg-white">
        {loading ? (
          <div className="m-4 h-48 animate-pulse rounded-lg bg-brand-mist" />
        ) : tab === 'refunds' ? (
          <RefundReviewPanel onChanged={load} />
        ) : tab === 'payouts' ? (
          <PayoutReviewPanel onChanged={load} />
        ) : tab === 'revenue' ? (
          <RevenueSummaryPanel />
        ) : tab === 'penalties' ? (
          <div className="p-4">
            <div className="mb-4 rounded-lg border border-black/10 p-3">
              <p className="flex items-center gap-2 text-[12px] font-semibold"><Gavel className="h-3.5 w-3.5 text-brand-orange" /> Manual adjustment</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-[1.4fr_0.6fr_0.5fr_1.6fr_auto]">
                <input value={adjust.email} onChange={(e) => setAdjust({ ...adjust, email: e.target.value })} placeholder="User email" className="h-9 rounded-lg border border-black/10 px-2 text-[11.5px]" />
                <input value={adjust.amount} onChange={(e) => setAdjust({ ...adjust, amount: e.target.value })} placeholder="Amount" type="number" className="h-9 rounded-lg border border-black/10 px-2 text-[11.5px]" />
                <input value={adjust.points} onChange={(e) => setAdjust({ ...adjust, points: e.target.value })} placeholder="Points" type="number" className="h-9 rounded-lg border border-black/10 px-2 text-[11.5px]" />
                <input value={adjust.reason} onChange={(e) => setAdjust({ ...adjust, reason: e.target.value })} placeholder="Reason (audited)" className="h-9 rounded-lg border border-black/10 px-2 text-[11.5px]" />
                <button onClick={submitAdjustment} disabled={busy === 'adjust'} className="h-9 rounded-full bg-brand-black px-4 text-[11px] font-semibold text-white disabled:opacity-60">Record</button>
              </div>
              <p className="mt-1.5 text-[10.5px] text-brand-ink/40">Every manual financial adjustment is written to the audit log with your name.</p>
            </div>
            <div className="space-y-2">
              {penalties.length === 0 && <p className="text-[12.5px] text-brand-ink/45">No penalties recorded.</p>}
              {penalties.map((p) => (
                <div key={p.id}>
                  <PenaltyList penalties={[p]} />
                  {p.status !== 'waived' && (
                    <button onClick={() => waivePenalty(p)} disabled={Boolean(busy)} className="mt-1 text-[10.5px] font-semibold text-brand-ink/50 underline">Waive penalty</button>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : tab === 'commissions' ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left">
              <thead><tr className="border-b border-black/10 bg-brand-mist/50 text-[10.5px] uppercase tracking-wider text-brand-ink/45"><th className="px-4 py-3 font-semibold">Job</th><th className="px-4 py-3 font-semibold">Rate</th><th className="px-4 py-3 font-semibold">Amount</th><th className="px-4 py-3 font-semibold">Status</th></tr></thead>
              <tbody>
                {commissions.map((c) => (
                  <tr key={c.id} className="border-b border-black/5 text-[12px] last:border-0">
                    <td className="px-4 py-3"><Link to={`/jobs/${c.job_id}`} className="font-semibold hover:text-brand-orange">Job {String(c.job_id || '').slice(-6).toUpperCase()}</Link></td>
                    <td className="px-4 py-3 text-brand-ink/55">{c.rate}%</td>
                    <td className="px-4 py-3 font-semibold">{money(c.amount)}</td>
                    <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                  </tr>
                ))}
                {commissions.length === 0 && <tr><td colSpan={4} className="px-4 py-10 text-center text-[12.5px] text-brand-ink/40">No commission records yet.</td></tr>}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead>
                <tr className="border-b border-black/10 bg-brand-mist/50 text-[10.5px] uppercase tracking-wider text-brand-ink/45">
                  <th className="px-4 py-3 font-semibold">Record</th>
                  <th className="px-4 py-3 font-semibold">Type</th>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Amount</th>
                  <th className="px-4 py-3 font-semibold">Refunded</th>
                  <th className="px-4 py-3 font-semibold">Commission</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id} className="border-b border-black/5 text-[12px] last:border-0">
                    <td className="px-4 py-3">
                      {p.job_id ? <Link to={`/jobs/${p.job_id}`} className="font-semibold hover:text-brand-orange">{p.job_title || 'Job'}</Link> : <span className="font-semibold">{p.job_title || 'Membership'}</span>}
                      <p className="text-[10.5px] text-brand-ink/40">{formatDate(p.paid_at || p.created_date)}</p>
                    </td>
                    <td className="px-4 py-3 capitalize text-brand-ink/55">{String(p.purchase_type || 'job').replace(/_/g, ' ')}</td>
                    <td className="px-4 py-3 text-brand-ink/55">{p.customer_email || p.worker_email}</td>
                    <td className="px-4 py-3 font-semibold">{money(p.amount)}</td>
                    <td className="px-4 py-3 text-brand-ink/55">{Number(p.refunded_amount) > 0 ? money(p.refunded_amount) : '—'}</td>
                    <td className="px-4 py-3 text-brand-ink/55">{Number(p.commission_amount) > 0 ? money(p.commission_amount) : '—'}</td>
                    <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                  </tr>
                ))}
                {payments.length === 0 && <tr><td colSpan={7} className="px-4 py-10 text-center text-[12.5px] text-brand-ink/40">No payment records yet.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {tab === 'payments' && (
        <div className="mt-4 rounded-xl border border-black/10 bg-white p-4">
          <p className="flex items-center gap-2 text-[12.5px] font-semibold"><TrendingUp className="h-3.5 w-3.5 text-brand-orange" /> Reconciliation</p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-brand-ink/55">
            Payments and deposits settle through the payment provider and are confirmed on the booking. Refunds are issued only from the Refund review tab, against the original provider reference, with a per-payment idempotency key so a retry cannot refund twice. Payouts are marked paid only with a provider transfer reference.
          </p>
        </div>
      )}
    </div>
  );
}