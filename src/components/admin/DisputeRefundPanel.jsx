import { useEffect, useState } from 'react';
import { Loader2, Undo2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import StatusBadge from '@/components/gig/StatusBadge';
import { money } from '@/lib/gig';

const arr = (x) => (Array.isArray(x) ? x : (x?.items || []));

// Refund handling for a dispute: request it, then approve or deny the provider refund.
export default function DisputeRefundPanel({ dispute, onChanged }) {
  const [refund, setRefund] = useState(null);
  const [payment, setPayment] = useState(null);
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = async () => {
    const refunds = arr(await base44.entities.Refund.filter({ job_id: dispute.job_id }, { sort: '-created_date', limit: 20 }));
    const active = refunds.find((r) => ['requested', 'approved'].includes(r.status)) || refunds[0] || null;
    setRefund(active);
    const payments = arr(await base44.entities.Payment.filter({ job_id: dispute.job_id }, { sort: '-created_date', limit: 20 }));
    const settled = payments.find((p) => ['succeeded', 'partially_refunded', 'disputed'].includes(p.status)) || null;
    setPayment(settled);
    if (settled) {
      const max = Math.max(0, Math.round((((settled.amount || 0) - (settled.refunded_amount || 0))) * 100) / 100);
      setAmount(String(max));
    }
  };

  useEffect(() => { if (dispute?.job_id) load(); }, [dispute?.id, dispute?.job_id]);

  const request = async () => {
    setBusy('request');
    setError('');
    setMessage('');
    try {
      const res = await base44.functions.invoke('disputeOps', { action: 'request_refund', dispute_id: dispute.id, amount: Number(amount) });
      if (res.data?.error) throw new Error(res.data.error);
      setMessage('Refund requested. Approve it below to send the money through the payment provider.');
      await load();
      onChanged?.();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setBusy('');
    }
  };

  const decide = async (approve) => {
    setBusy(approve ? 'approve' : 'deny');
    setError('');
    setMessage('');
    try {
      const res = await base44.functions.invoke('paymentOps', {
        action: 'review_refund',
        refund_id: refund.id,
        approve,
        notes,
        amount: Number(refund.amount),
      });
      if (res.data?.error) throw new Error(res.data.error);
      setMessage(approve ? 'Refund issued through the payment provider.' : 'Refund request denied.');
      setNotes('');
      await load();
      onChanged?.();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="rounded-xl border border-black/10 bg-white p-4">
      <p className="flex items-center gap-2 font-display text-[14px] font-extrabold"><Undo2 className="h-4 w-4 text-brand-orange" /> Refund</p>
      {!payment && <p className="mt-2 text-[11.5px] text-brand-ink/50">No settled payment exists for this job, so there is nothing to refund.</p>}

      {payment && (
        <div className="mt-2 space-y-1.5 text-[11.5px]">
          <div className="flex justify-between"><span className="text-brand-ink/55">Settled payment</span><span className="font-semibold">{money(payment.amount)} · {payment.purchase_type}</span></div>
          <div className="flex justify-between"><span className="text-brand-ink/55">Already refunded</span><span className="font-semibold">{money(payment.refunded_amount || 0)}</span></div>
        </div>
      )}

      {refund && (
        <div className="mt-3 rounded-lg border border-black/10 p-2.5">
          <div className="flex items-center justify-between"><span className="text-[11.5px] font-semibold">{money(refund.amount)} · {String(refund.refund_type || '').replace(/_/g, ' ')}</span><StatusBadge status={refund.status} /></div>
          <p className="mt-1 text-[10.5px] text-brand-ink/50">{refund.reason}</p>
          {refund.decision_notes && <p className="mt-1 text-[10.5px] text-brand-ink/45">Note: {refund.decision_notes}</p>}
        </div>
      )}

      {payment && (!refund || ['requested', 'approved'].includes(refund.status)) && (
        <div className="mt-3 space-y-2">
          {!refund && (
            <div className="flex items-center gap-2">
              <input value={amount} onChange={(e) => setAmount(e.target.value)} type="number" min="0" step="0.01" className="h-9 w-28 rounded-lg border border-black/10 px-2 text-[11.5px]" />
              <button onClick={request} disabled={busy === 'request'} className="rounded-full bg-brand-black px-3.5 py-2 text-[11px] font-semibold text-white disabled:opacity-50">
                {busy === 'request' ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Request refund'}
              </button>
            </div>
          )}
          {refund && refund.status === 'requested' && (
            <>
              <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Decision note for the audit record" className="h-9 w-full rounded-lg border border-black/10 px-2.5 text-[11.5px]" />
              <div className="flex gap-2">
                <button onClick={() => decide(true)} disabled={busy === 'approve'} className="rounded-full bg-emerald-600 px-3.5 py-2 text-[11px] font-semibold text-white disabled:opacity-50">
                  {busy === 'approve' ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Approve and refund'}
                </button>
                <button onClick={() => decide(false)} disabled={busy === 'deny'} className="rounded-full border border-black/10 px-3.5 py-2 text-[11px] font-semibold text-brand-ink/60">Deny</button>
              </div>
            </>
          )}
        </div>
      )}

      {error && <p className="mt-2 text-[11px] text-red-600">{error}</p>}
      {message && <p className="mt-2 text-[11px] text-emerald-700">{message}</p>}
      <p className="mt-2 text-[10px] leading-relaxed text-brand-ink/40">Refunds only go out through the payment provider after an administrator approves them, and each decision is audited.</p>
    </div>
  );
}