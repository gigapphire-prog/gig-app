import { useEffect, useState } from 'react';
import { Loader2, Check, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import StatusBadge from '@/components/gig/StatusBadge';
import { money, formatDate } from '@/lib/gig';

const arr = (x) => (Array.isArray(x) ? x : (x?.items || []));

// Administrator review of refund requests. Approving issues a real provider refund.
export default function RefundReviewPanel({ onChanged }) {
  const [refunds, setRefunds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [notes, setNotes] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    const rows = await base44.entities.Refund.list('-created_date', 100);
    setRefunds(arr(rows));
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const decide = async (refund, approve) => {
    setBusy(refund.id);
    setMessage('');
    setError('');
    try {
      const res = await base44.functions.invoke('paymentOps', {
        action: 'review_refund',
        refund_id: refund.id,
        approve,
        notes,
        amount: Number(refund.amount),
      });
      if (res.data?.error) throw new Error(res.data.error);
      setMessage(approve ? `Refund of ${money(refund.amount)} issued through the payment provider.` : 'Refund request denied.');
      setNotes('');
      await load();
      onChanged?.();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setBusy('');
    }
  };

  const open = refunds.filter((r) => ['requested', 'approved'].includes(r.status));

  if (loading) return <div className="h-32 animate-pulse rounded-xl bg-white" />;

  return (
    <div className="p-4">
      {(message || error) && (
        <div className="mb-3 space-y-2">
          {message && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">{message}</p>}
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}
        </div>
      )}
      <input
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Decision note (recorded in the audit log)"
        className="mb-3 h-10 w-full rounded-lg border border-black/10 px-3 text-[12px] outline-none focus:border-brand-orange"
      />
      {open.length === 0 && <p className="text-[12.5px] text-brand-ink/45">No refund requests waiting for review.</p>}
      <div className="space-y-2">
        {open.map((r) => (
          <div key={r.id} className="rounded-lg border border-black/10 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[12.5px] font-semibold">{money(r.amount)} · {String(r.refund_type || 'partial').replace(/_/g, ' ')}</p>
                <p className="text-[11px] text-brand-ink/50">{r.customer_email || r.requested_by} · {formatDate(r.created_date)}</p>
              </div>
              <StatusBadge status={r.status} />
            </div>
            <p className="mt-1 text-[11.5px] text-brand-ink/60">{r.reason}</p>
            <div className="mt-2 flex gap-2">
              <button onClick={() => decide(r, true)} disabled={Boolean(busy)} className="inline-flex items-center gap-1.5 rounded-full bg-brand-black px-3.5 py-2 text-[11px] font-semibold text-white disabled:opacity-60">
                {busy === r.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />} Approve &amp; refund
              </button>
              <button onClick={() => decide(r, false)} disabled={Boolean(busy)} className="inline-flex items-center gap-1.5 rounded-full border border-black/15 px-3.5 py-2 text-[11px] font-semibold disabled:opacity-60">
                <X className="h-3 w-3" /> Deny
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}