import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, ShieldCheck, Wallet, ArrowUpRight, Receipt, RotateCcw } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import PageHead from '@/components/gig/PageHead';
import StatCard from '@/components/gig/StatCard';
import StatusBadge from '@/components/gig/StatusBadge';
import EmptyState from '@/components/gig/EmptyState';
import PenaltyList from '@/components/payments/PenaltyList';
import { money, formatDate } from '@/lib/gig';

const arr = (x) => (Array.isArray(x) ? x : (x?.items || []));
const TABS = [['payments', 'Payments'], ['deposits', 'Deposits'], ['refunds', 'Refunds'], ['fees', 'Fees & penalties']];

export default function Payments() {
  const { user } = useAuth();
  const [payments, setPayments] = useState([]);
  const [refunds, setRefunds] = useState([]);
  const [penalties, setPenalties] = useState([]);
  const [tab, setTab] = useState('payments');
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [refundFor, setRefundFor] = useState(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');

  const load = async () => {
    const [p, r, pen] = await Promise.all([
      base44.entities.Payment.filter({ customer_id: user.id }, { sort: '-created_date', limit: 200 }),
      base44.entities.Refund.filter({ customer_id: user.id }, { sort: '-created_date', limit: 100 }).catch(() => []),
      base44.entities.Penalty.filter({ user_id: user.id }, { sort: '-created_date', limit: 100 }).catch(() => []),
    ]);
    setPayments(p.items || []);
    setRefunds(arr(r));
    setPenalties(arr(pen));
    setLoading(false);
  };

  useEffect(() => { if (user) load(); }, [user]);

  const checkPending = async () => {
    setChecking(true);
    setError('');
    setMessage('');
    try {
      await base44.functions.invoke('confirmPayment', {});
      const res = await base44.functions.invoke('paymentOps', { action: 'confirm_deposit' });
      const confirmed = res.data?.confirmed || 0;
      setMessage(confirmed ? `${confirmed} deposit confirmed.` : 'Payment status refreshed.');
      await load();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setChecking(false);
    }
  };

  const submitRefund = async () => {
    if (!refundFor) return;
    setBusy(refundFor.id);
    setError('');
    setMessage('');
    try {
      const res = await base44.functions.invoke('paymentOps', {
        action: 'request_refund',
        payment_id: refundFor.id,
        amount: Number(refundAmount) || Number(refundFor.amount),
        reason: refundReason || 'Refund requested by customer',
        refund_type: refundFor.purchase_type === 'deposit' ? 'deposit' : 'partial',
      });
      if (res.data?.error) throw new Error(res.data.error);
      setMessage('Refund requested. GIG reviews refunds before they are issued.');
      setRefundFor(null);
      setRefundReason('');
      await load();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setBusy('');
    }
  };

  const jobPayments = payments.filter((p) => p.purchase_type === 'job' || p.purchase_type === 'subscription');
  const deposits = payments.filter((p) => p.purchase_type === 'deposit');
  const succeeded = payments.filter((p) => ['succeeded', 'partially_refunded', 'refunded'].includes(p.status));
  const totalPaid = succeeded.reduce((sum, p) => sum + (Number(p.amount) || 0) - (Number(p.refunded_amount) || 0), 0);
  const depositTotal = deposits.filter((p) => p.status === 'succeeded').reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const refundedTotal = refunds.filter((r) => r.status === 'processed').reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
  const outstanding = deposits.filter((p) => ['pending', 'processing'].includes(p.status)).reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  return (
    <div>
      <PageHead eyebrow="Payments" title="Payments, deposits & receipts" subtitle="Every deposit, payment, refund and fee is recorded against its booking." />

      <div className="mb-5 flex flex-col justify-between gap-3 rounded-xl border border-black/10 bg-white p-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-[12.5px] font-semibold">Card details are handled by the payment provider</p>
          <p className="mt-0.5 text-[11.5px] leading-relaxed text-brand-ink/55">
            GIG never stores card numbers or security codes. If you just paid and the status has not updated, check again.
          </p>
        </div>
        <button onClick={checkPending} disabled={checking} className="shrink-0 rounded-full bg-brand-black px-4 py-2.5 text-[12px] font-semibold text-white disabled:opacity-60">
          {checking ? 'Checking...' : 'Check payment status'}
        </button>
      </div>

      {(message || error) && (
        <div className="mb-4 space-y-2">
          {message && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">{message}</p>}
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Net paid" value={money(totalPaid)} hint="After refunds" icon={Wallet} accent />
        <StatCard label="Deposits paid" value={money(depositTotal)} hint={`${deposits.length} deposit records`} icon={CreditCard} />
        <StatCard label="Refunded" value={money(refundedTotal)} hint={`${refunds.length} refund records`} icon={RotateCcw} />
        <StatCard label="Outstanding" value={money(outstanding)} hint="Deposits still pending" icon={Receipt} />
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {TABS.map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} className={`rounded-full px-3.5 py-2 text-[11.5px] font-semibold ${tab === key ? 'bg-brand-black text-white' : 'border border-black/10 bg-white text-brand-ink/60'}`}>{label}</button>
        ))}
      </div>

      <div className="mt-4 grid gap-5 lg:grid-cols-[1.4fr_0.6fr]">
        <div className="rounded-xl border border-black/10 bg-white p-5">
          {loading ? (
            <div className="h-32 animate-pulse rounded-lg bg-brand-mist" />
          ) : tab === 'fees' ? (
            <PenaltyList penalties={penalties} empty="No cancellation fees or penalties on record." />
          ) : tab === 'refunds' ? (
            <>
              <p className="font-display text-[15px] font-extrabold">Refunds</p>
              {refunds.length === 0 ? (
                <div className="mt-3"><EmptyState compact icon={RotateCcw} title="No refunds yet" description="Refund requests and approved refunds appear here." /></div>
              ) : (
                <div className="mt-3 space-y-2">
                  {refunds.map((r) => (
                    <div key={r.id} className="rounded-lg border border-black/10 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[12.5px] font-semibold">{money(r.amount)} · {String(r.refund_type || 'partial').replace(/_/g, ' ')}</p>
                        <StatusBadge status={r.status} />
                      </div>
                      <p className="mt-1 text-[11.5px] text-brand-ink/55">{r.reason}</p>
                      <p className="mt-0.5 text-[10.5px] text-brand-ink/40">{formatDate(r.processed_at || r.created_date)}{r.provider_refund_id ? ` · ref ${r.provider_refund_id}` : ''}</p>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              <p className="font-display text-[15px] font-extrabold">{tab === 'deposits' ? 'Deposits' : 'Payment history'}</p>
              {(tab === 'deposits' ? deposits : jobPayments).length === 0 ? (
                <div className="mt-4"><EmptyState compact icon={Receipt} title="Nothing here yet" description="Records appear as soon as a payment or deposit is started." /></div>
              ) : (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full min-w-[560px] text-left">
                    <thead>
                      <tr className="border-b border-black/10 text-[10.5px] uppercase tracking-wider text-brand-ink/40">
                        <th className="pb-2 font-semibold">{tab === 'deposits' ? 'Booking' : 'Job'}</th>
                        <th className="pb-2 font-semibold">Date</th>
                        <th className="pb-2 font-semibold">Amount</th>
                        <th className="pb-2 font-semibold">Status</th>
                        <th className="pb-2 font-semibold">Receipt</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(tab === 'deposits' ? deposits : jobPayments).map((p) => (
                        <tr key={p.id} className="border-b border-black/5 text-[12.5px] last:border-0">
                          <td className="py-2.5">
                            {p.job_id ? <Link to={`/jobs/${p.job_id}`} className="font-semibold hover:text-brand-orange">{p.job_title || 'Booking'}</Link> : <span className="font-semibold">{p.job_title || 'Membership'}</span>}
                          </td>
                          <td className="py-2.5 text-brand-ink/55">{formatDate(p.paid_at || p.created_date)}</td>
                          <td className="py-2.5 font-semibold">
                            {money(p.amount)}
                            {Number(p.refunded_amount) > 0 && <span className="ml-1 text-[10.5px] font-normal text-brand-ink/45">(-{money(p.refunded_amount)})</span>}
                          </td>
                          <td className="py-2.5"><StatusBadge status={p.status} /></td>
                          <td className="py-2.5">
                            <div className="flex items-center gap-2">
                              <span className="text-[10.5px] text-brand-ink/40">{p.payment_reference ? `ref ${String(p.payment_reference).slice(-10)}` : '—'}</span>
                              {p.status === 'succeeded' && (
                                <button onClick={() => { setRefundFor(p); setRefundAmount(String(p.amount)); }} className="rounded-full border border-black/10 px-2 py-0.5 text-[10px] font-semibold text-brand-ink/60">Request refund</button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {refundFor && (
            <div className="mt-4 rounded-lg border border-black/10 bg-brand-mist/60 p-3">
              <p className="text-[12px] font-semibold">Request a refund for {money(refundFor.amount)}</p>
              <div className="mt-2 flex flex-wrap items-end gap-2">
                <input type="number" min="0" step="0.01" value={refundAmount} onChange={(e) => setRefundAmount(e.target.value)} className="h-9 w-28 rounded-lg border border-black/10 px-2 text-[12px]" />
                <input value={refundReason} onChange={(e) => setRefundReason(e.target.value)} placeholder="Reason" className="h-9 flex-1 rounded-lg border border-black/10 px-2 text-[12px]" />
                <button onClick={submitRefund} disabled={Boolean(busy)} className="rounded-full bg-brand-black px-4 py-2 text-[11.5px] font-semibold text-white disabled:opacity-60">Submit request</button>
                <button onClick={() => setRefundFor(null)} className="rounded-full border border-black/15 px-3 py-2 text-[11.5px] font-semibold">Close</button>
              </div>
              <p className="mt-2 text-[10.5px] text-brand-ink/45">Refunds are issued by the payment provider only after GIG approves the request.</p>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-black/10 bg-white p-5">
            <p className="flex items-center gap-2 font-display text-[15px] font-extrabold"><ShieldCheck className="h-4 w-4 text-brand-orange" /> Cancellation terms</p>
            <p className="mt-2 text-[12px] leading-relaxed text-brand-ink/55">
              The fee for cancelling depends on how close to the start you cancel. The exact fee for each booking is shown on the booking card before you cancel, and a fee is only charged where the state's recorded law permits it.
            </p>
          </div>

          <div className="rounded-xl bg-brand-black p-5 text-white">
            <p className="eyebrow text-[9.5px] text-white/40">Deposits</p>
            <p className="mt-2 text-[12.5px] leading-relaxed text-white/60">
              A deposit is collected through the payment provider and recorded against its booking. If a booking is cancelled, the refund is calculated from the deposit actually paid and requires GIG approval.
            </p>
            <Link to="/book" className="mt-4 inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand-orange">Go to bookings <ArrowUpRight className="h-3 w-3" /></Link>
          </div>
        </div>
      </div>
    </div>
  );
}