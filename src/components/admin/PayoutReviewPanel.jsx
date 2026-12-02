import { useEffect, useState } from 'react';
import { Loader2, Wallet } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import StatusBadge from '@/components/gig/StatusBadge';
import { money, formatDate } from '@/lib/gig';

const arr = (x) => (Array.isArray(x) ? x : (x?.items || []));

// Payout approval. A payout is only marked paid with a provider transfer reference.
export default function PayoutReviewPanel({ onChanged }) {
  const [payouts, setPayouts] = useState([]);
  const [transfer, setTransfer] = useState({});
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    const rows = await base44.entities.Payout.list('-created_date', 100);
    setPayouts(arr(rows));
  };

  useEffect(() => { load(); }, []);

  const call = async (payout, payload, success) => {
    setBusy(payout.id);
    setMessage('');
    setError('');
    try {
      const res = await base44.functions.invoke('paymentOps', { payout_id: payout.id, ...payload });
      if (res.data?.error) throw new Error(res.data.error);
      setMessage(success);
      await load();
      onChanged?.();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="p-4">
      {(message || error) && (
        <div className="mb-3 space-y-2">
          {message && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">{message}</p>}
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}
        </div>
      )}
      {payouts.length === 0 && <p className="text-[12.5px] text-brand-ink/45">No payout requests yet.</p>}
      <div className="space-y-2">
        {payouts.map((p) => (
          <div key={p.id} className="rounded-lg border border-black/10 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[12.5px] font-semibold">{p.worker_name || p.worker_email} · {money(p.amount)}</p>
                <p className="text-[11px] text-brand-ink/50">
                  Requested {formatDate(p.requested_date || p.created_date)}
                  {p.stripe_transfer_id ? ` · transfer ${p.stripe_transfer_id}` : ''}
                  {p.failure_reason ? ` · ${p.failure_reason}` : ''}
                </p>
              </div>
              <StatusBadge status={p.status} />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {p.status === 'requested' && (
                <button onClick={() => call(p, { action: 'approve_payout' }, 'Payout approved and marked processing.')} disabled={Boolean(busy)} className="inline-flex items-center gap-1.5 rounded-full bg-brand-black px-3.5 py-2 text-[11px] font-semibold text-white disabled:opacity-60">
                  {busy === p.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Wallet className="h-3 w-3" />} Approve
                </button>
              )}
              {['requested', 'processing'].includes(p.status) && (
                <>
                  <input
                    value={transfer[p.id] || ''}
                    onChange={(e) => setTransfer({ ...transfer, [p.id]: e.target.value })}
                    placeholder="Provider transfer reference"
                    className="h-9 flex-1 rounded-lg border border-black/10 px-2 text-[11.5px]"
                  />
                  <button
                    onClick={() => call(p, { action: 'confirm_payout', transfer_id: transfer[p.id] }, 'Payout marked paid against the provider transfer.')}
                    disabled={!transfer[p.id] || Boolean(busy)}
                    className="rounded-full border border-black/15 px-3 py-2 text-[11px] font-semibold disabled:opacity-50"
                  >
                    Mark paid
                  </button>
                  <button onClick={() => call(p, { action: 'confirm_payout', failed: true, reason: 'Transfer failed' }, 'Payout marked failed.')} disabled={Boolean(busy)} className="rounded-full border border-black/15 px-3 py-2 text-[11px] font-semibold text-red-600 disabled:opacity-50">
                    Mark failed
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[10.5px] leading-relaxed text-brand-ink/40">
        A payout stays unpaid until the provider returns a transfer reference. Worker payouts need a connected Stripe account; without one, send the transfer yourself and record its reference here.
      </p>
    </div>
  );
}