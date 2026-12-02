import { useEffect, useState } from 'react';
import { Loader2, CreditCard, Info, CheckCircle2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { launchCheckout } from '@/lib/checkout';
import { money } from '@/lib/gig';

// Deposit amount and cancellation terms shown before the customer pays or cancels.
export default function DepositPayPanel({ booking, onPaid }) {
  const [quote, setQuote] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = async () => {
    const res = await base44.functions.invoke('paymentOps', { action: 'quote', booking_id: booking.id });
    if (!res.data?.error) setQuote(res.data);
  };

  useEffect(() => { load(); }, [booking.id]);

  const payDeposit = async () => {
    setBusy('pay');
    setError('');
    setNotice('');
    try {
      await launchCheckout(async () => {
        const res = await base44.functions.invoke('paymentOps', { action: 'create_deposit', booking_id: booking.id });
        if (res.data?.error) throw new Error(res.data.error);
        return res.data.url;
      });
    } catch (e) {
      setError(e.message || 'Could not start the deposit checkout');
    } finally {
      setBusy('');
    }
  };

  const checkDeposit = async () => {
    setBusy('check');
    setError('');
    setNotice('');
    try {
      const res = await base44.functions.invoke('paymentOps', { action: 'confirm_deposit', booking_id: booking.id });
      setNotice(res.data?.confirmed ? 'Deposit confirmed.' : 'No settled deposit found yet.');
      await load();
      onPaid?.();
    } catch (e) {
      setError(e.message || 'Could not check the deposit');
    } finally {
      setBusy('');
    }
  };

  if (!quote) return null;
  const deposit = quote.deposit || {};
  const cancel = quote.cancellation || {};
  const depositDue = deposit.required && deposit.paid_status !== 'paid';

  return (
    <div className="mt-3 rounded-lg border border-black/10 bg-brand-mist/50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 text-[12px] font-semibold">
            <CreditCard className="h-3.5 w-3.5 text-brand-orange" />
            {deposit.required ? `Deposit due ${money(deposit.amount)}` : 'No deposit required'}
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-brand-ink/55">{deposit.reason}</p>
        </div>
        {depositDue && (
          <div className="flex gap-2">
            <button onClick={payDeposit} disabled={Boolean(busy)} className="inline-flex items-center gap-1.5 rounded-full bg-brand-black px-3.5 py-2 text-[11px] font-semibold text-white disabled:opacity-60">
              {busy === 'pay' ? <Loader2 className="h-3 w-3 animate-spin" /> : null} Pay deposit
            </button>
            <button onClick={checkDeposit} disabled={Boolean(busy)} className="rounded-full border border-black/15 px-3 py-2 text-[11px] font-semibold disabled:opacity-60">
              {busy === 'check' ? 'Checking...' : 'I paid'}
            </button>
          </div>
        )}
        {deposit.paid_status === 'paid' && (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" /> Deposit paid
          </span>
        )}
      </div>

      <div className="mt-2 flex items-start gap-1.5 border-t border-black/10 pt-2 text-[11px] leading-relaxed text-brand-ink/55">
        <Info className="mt-0.5 h-3 w-3 shrink-0 text-brand-ink/35" />
        <span>
          If you cancel now ({cancel.label || 'timing pending'}): {cancel.fee_allowed
            ? `${cancel.fee_percent}% of what you paid may be retained${cancel.estimated_fee ? `, about ${money(cancel.estimated_fee)}` : ''}.`
            : 'no cancellation fee applies in this state.'}
        </span>
      </div>

      {error && <p className="mt-2 rounded bg-red-50 px-2 py-1.5 text-[11px] text-red-700">{error}</p>}
      {notice && <p className="mt-2 rounded bg-emerald-50 px-2 py-1.5 text-[11px] text-emerald-700">{notice}</p>}
    </div>
  );
}