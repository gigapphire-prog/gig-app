import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, CreditCard, Wallet, RotateCcw, Receipt } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PageHead from '@/components/gig/PageHead';
import StatusBadge from '@/components/gig/StatusBadge';
import StatCard from '@/components/gig/StatCard';
import EmptyState from '@/components/gig/EmptyState';
import { money, formatDate } from '@/lib/gig';

const arr = (x) => (Array.isArray(x) ? x : (x?.items || []));

export default function AdminPayments() {
  const [payments, setPayments] = useState([]);
  const [commissions, setCommissions] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [refunds, setRefunds] = useState([]);
  const [tab, setTab] = useState('payments');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [refundFor, setRefundFor] = useState(null);
  const [refundAmount, setRefundAmount] = useState('');

  const load = async () => {
    const [p, c, po, r] = await Promise.all([
      base44.entities.Payment.list('-created_date', 500).catch(() => []),
      base44.entities.Commission.list('-created_date', 500).catch(() => []),
      base44.entities.Payout.list('-created_date', 500).catch(() => []),
      base44.entities.Refund.list('-created_date', 200).catch(() => []),
    ]);
    setPayments(arr(p));
    setCommissions(arr(c));
    setPayouts(arr(po));
    setRefunds(arr(r));
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const sendPayout = async (payout) => {
    setBusy(payout.id);
    setError('');
    setMessage('');
    try {
      const res = await base44.functions.invoke('adminOps', { action: 'mark_payout_paid', payout_id: payout.id });
      if (res.data?.error) throw new Error(res.data.error);
      setMessage(`Payout of ${money(payout.amount)} marked paid.`);
      await load();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setBusy('');
    }
  };

  const submitRefund = async () => {
    if (!refundFor) return;
    setBusy(refundFor.id);
    setError('');
    setMessage('');
    try {
      const res = await base44.functions.invoke('adminOps', { action: 'refund_payment', payment_id: refundFor.id, amount: Number(refundAmount) || refundFor.amount, reason: 'Administrator refund' });
      if (res.data?.error) throw new Error(res.data.error);
      setMessage('Refund processed.');
      setRefundFor(null);
      setRefundAmount('');
      await load();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setBusy('');
    }
  };

  const volume = payments.filter((p) => p.status === 'succeeded').reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const commissionTotal = commissions.reduce((s, c) => s + (Number(c.amount) || 0), 0);
  const pendingPayouts = payouts.filter((p) => ['requested', 'processing'].includes(p.status));
  const failed = payments.filter((p) => p.status === 'failed');

  return (
    <div>
      <PageHead eyebrow="Financial management" title="Payments, commissions & payouts" subtitle="Payment records, commission revenue, worker payouts and refunds." />

      <div className="mb-4 rounded-xl border border-black/10 bg-white p-4">
        <p className="text-[12.5px] font-semibold">Base44 Payments</p>
        <p className="mt-0.5 text-[11.5px] leading-relaxed text-brand-ink/55">
          Customer payments are collected through Base44 Payments and confirmed on the job record. Worker payouts are sent to the
          worker outside the platform, then marked paid here so the ledger stays accurate. Refunds are issued through Base44 Payments.
        </p>
      </div>

      {(message || error) && (
        <div className="mb-4 space-y-2">
          {message && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">{message}</p>}
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Payment volume" value={money(volume)} hint="Successful payments" icon={CreditCard} accent />
        <StatCard label="Commission revenue" value={money(commissionTotal)} hint="Recorded commission" icon={Receipt} />
        <StatCard label="Pending payouts" value={money(pendingPayouts.reduce((s, p) => s + (Number(p.amount) || 0), 0))} hint={`${pendingPayouts.length} requests`} icon={Wallet} />
        <StatCard label="Failed payments" value={failed.length} hint="Needs follow-up" icon={RotateCcw} />
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {[['payments', 'Payments'], ['commissions', 'Commissions'], ['payouts', 'Payouts'], ['refunds', 'Refunds']].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} className={`rounded-full px-3.5 py-2 text-[11.5px] font-semibold ${tab === key ? 'bg-brand-black text-white' : 'border border-black/10 bg-white text-brand-ink/60'}`}>{label}</button>
        ))}
      </div>

      {loading ? (
        <div className="mt-4 h-64 animate-pulse rounded-xl bg-white" />
      ) : (
        <div className="mt-4 overflow-hidden rounded-xl border border-black/10 bg-white">
          {tab === 'payments' && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left">
                <thead>
                  <tr className="border-b border-black/10 bg-brand-mist/50 text-[10.5px] uppercase tracking-wider text-brand-ink/45">
                    <th className="px-4 py-3 font-semibold">Job</th>
                    <th className="px-4 py-3 font-semibold">Customer</th>
                    <th className="px-4 py-3 font-semibold">Amount</th>
                    <th className="px-4 py-3 font-semibold">Commission</th>
                    <th className="px-4 py-3 font-semibold">Worker earnings</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id} className="border-b border-black/5 text-[12px] last:border-0">
                      <td className="px-4 py-3"><Link to={`/jobs/${p.job_id}`} className="font-semibold hover:text-brand-orange">{p.job_title || 'Job'}</Link><p className="text-[10.5px] text-brand-ink/40">{formatDate(p.created_date)}</p></td>
                      <td className="px-4 py-3 text-brand-ink/55">{p.customer_email}</td>
                      <td className="px-4 py-3 font-semibold">{money(p.amount)}</td>
                      <td className="px-4 py-3 text-brand-ink/55">{money(p.commission_amount)} ({p.commission_rate}%)</td>
                      <td className="px-4 py-3 text-brand-ink/55">{money(p.worker_earnings)}</td>
                      <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                      <td className="px-4 py-3">
                        {p.status === 'succeeded' && (
                          <button onClick={() => { setRefundFor(p); setRefundAmount(String(p.amount)); }} className="rounded-full border border-black/10 px-2.5 py-1 text-[10.5px] font-semibold text-brand-ink/60">Refund</button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {payments.length === 0 && <tr><td colSpan={7} className="px-4 py-10 text-center text-[12.5px] text-brand-ink/40">No payment records yet.</td></tr>}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'commissions' && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left">
                <thead><tr className="border-b border-black/10 bg-brand-mist/50 text-[10.5px] uppercase tracking-wider text-brand-ink/45"><th className="px-4 py-3 font-semibold">Job</th><th className="px-4 py-3 font-semibold">Rate</th><th className="px-4 py-3 font-semibold">Amount</th><th className="px-4 py-3 font-semibold">Status</th></tr></thead>
                <tbody>
                  {commissions.map((c) => (
                    <tr key={c.id} className="border-b border-black/5 text-[12px] last:border-0">
                      <td className="px-4 py-3"><Link to={`/jobs/${c.job_id}`} className="font-semibold hover:text-brand-orange">Job {c.job_id.slice(-6).toUpperCase()}</Link></td>
                      <td className="px-4 py-3 text-brand-ink/55">{c.rate}%</td>
                      <td className="px-4 py-3 font-semibold">{money(c.amount)}</td>
                      <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                    </tr>
                  ))}
                  {commissions.length === 0 && <tr><td colSpan={4} className="px-4 py-10 text-center text-[12.5px] text-brand-ink/40">No commission records yet.</td></tr>}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'payouts' && (
            <div className="divide-y divide-black/5">
              {payouts.length === 0 && <div className="p-6"><EmptyState compact icon={Wallet} title="No payout requests" description="Worker payout requests appear here for processing." /></div>}
              {payouts.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div>
                    <p className="text-[12.5px] font-semibold">{p.worker_name || p.worker_email || 'Worker'} · {money(p.amount)}</p>
                    <p className="text-[10.5px] text-brand-ink/45">Requested {formatDate(p.requested_date || p.created_date)}{p.paid_date ? ` · paid ${formatDate(p.paid_date)}` : ''}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={p.status} />
                    {['requested', 'processing'].includes(p.status) && (
                      <button onClick={() => sendPayout(p)} disabled={busy === p.id} className="inline-flex items-center gap-1 rounded-full bg-brand-orange px-3 py-1.5 text-[10.5px] font-semibold text-white disabled:opacity-50">
                        {busy === p.id ? <Loader2 className="h-3 w-3 animate-spin" /> : null} Mark paid
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'refunds' && (
            <div className="divide-y divide-black/5">
              {refunds.length === 0 && <div className="p-6"><EmptyState compact icon={RotateCcw} title="No refunds issued" description="Refunds processed through Base44 Payments are recorded here." /></div>}
              {refunds.map((r) => (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div>
                    <p className="text-[12.5px] font-semibold">{money(r.amount)} · {r.reason}</p>
                    <p className="text-[10.5px] text-brand-ink/45">{formatDate(r.created_date)} {r.processed_by ? `· ${r.processed_by}` : ''}</p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {refundFor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-5">
            <p className="font-display text-[15px] font-extrabold">Refund payment</p>
            <p className="mt-1 text-[12px] text-brand-ink/55">{refundFor.job_title} · paid {money(refundFor.amount)}</p>
            <input type="number" value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} className="mt-3 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
            <div className="mt-3 flex gap-2">
              <button onClick={() => setRefundFor(null)} className="flex-1 rounded-full border border-black/10 px-4 py-2.5 text-[12px] font-semibold">Cancel</button>
              <button onClick={submitRefund} disabled={busy === refundFor.id} className="flex-1 rounded-full bg-brand-orange px-4 py-2.5 text-[12px] font-semibold text-white disabled:opacity-60">
                {busy === refundFor.id ? 'Processing...' : 'Issue refund'}
              </button>
            </div>
            <p className="mt-2 text-[10.5px] text-brand-ink/40">Refunds require a confirmed Base44 Payments payment with a provider reference.</p>
          </div>
        </div>
      )}
    </div>
  );
}