import { Plus, Trash2 } from 'lucide-react';
import { DEFAULT_TIERS } from '@/lib/paymentDefaults';

// Deposit, cancellation tier and penalty configuration for the admin settings form.
export default function DepositPolicyFields({ settings, update }) {
  const tiers = Array.isArray(settings.cancellation_tiers) && settings.cancellation_tiers.length
    ? settings.cancellation_tiers
    : DEFAULT_TIERS;

  const setTier = (index, patch) => {
    update('cancellation_tiers', tiers.map((t, i) => (i === index ? { ...t, ...patch } : t)));
  };
  const addTier = () => update('cancellation_tiers', [...tiers, { label: 'New window', hours_before: 1, fee_percent: 0 }]);
  const removeTier = (index) => update('cancellation_tiers', tiers.filter((_, i) => i !== index));

  return (
    <>
      <section className="rounded-xl border border-black/10 bg-white p-5">
        <p className="font-display text-[15px] font-extrabold">Customer deposits</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <label className="text-[12px] font-medium text-brand-ink/60">Deposit type</label>
            <select value={settings.deposit_mode || 'none'} onChange={(e) => update('deposit_mode', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange">
              <option value="none">No deposit</option>
              <option value="percent">Percentage of the job</option>
              <option value="fixed">Fixed amount</option>
            </select>
          </div>
          <div>
            <label className="text-[12px] font-medium text-brand-ink/60">Deposit percentage (%)</label>
            <input type="number" min="0" max="100" value={settings.deposit_percent ?? 20} onChange={(e) => update('deposit_percent', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
          </div>
          <div>
            <label className="text-[12px] font-medium text-brand-ink/60">Fixed deposit (USD)</label>
            <input type="number" min="0" value={settings.deposit_fixed_amount ?? 25} onChange={(e) => update('deposit_fixed_amount', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
          </div>
        </div>
        <p className="mt-2 text-[10.5px] leading-relaxed text-brand-ink/40">
          A deposit is only collected in states whose compliance record permits deposits. States marked not reviewed collect none.
        </p>

        <div className="mt-4 rounded-lg border border-black/10 p-3">
          <label className="flex items-center justify-between text-[12px]">
            <span>Require a worker deposit before accepting bookings</span>
            <input type="checkbox" checked={Boolean(settings.worker_deposit_enabled)} onChange={(e) => update('worker_deposit_enabled', e.target.checked)} className="h-4 w-4 accent-[#FF6B00]" />
          </label>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-[11.5px] font-medium text-brand-ink/60">Worker deposit amount (USD)</label>
              <input type="number" min="0" value={settings.worker_deposit_amount ?? 0} onChange={(e) => update('worker_deposit_amount', e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-black/10 px-3 text-[12.5px]" />
            </div>
            <div className="flex items-end">
              <label className="flex w-full items-center justify-between rounded-lg border border-black/10 px-3 py-2.5 text-[11.5px]">
                <span>Refundable</span>
                <input type="checkbox" checked={settings.worker_deposit_refundable !== false} onChange={(e) => update('worker_deposit_refundable', e.target.checked)} className="h-4 w-4 accent-[#FF6B00]" />
              </label>
            </div>
          </div>
          <textarea
            rows={2}
            value={settings.worker_deposit_terms || ''}
            onChange={(e) => update('worker_deposit_terms', e.target.value)}
            placeholder="Deposit terms disclosed to the worker before they pay (required before deposits are collected)."
            className="mt-3 w-full rounded-lg border border-black/10 p-2.5 text-[12px]"
          />
        </div>
      </section>

      <section className="rounded-xl border border-black/10 bg-white p-5">
        <p className="font-display text-[15px] font-extrabold">Cancellation windows &amp; penalties</p>
        <div className="mt-3 space-y-2">
          {tiers.map((tier, index) => (
            <div key={index} className="grid grid-cols-[1fr_80px_80px_32px] items-center gap-2">
              <input value={tier.label || ''} onChange={(e) => setTier(index, { label: e.target.value })} placeholder="Window label" className="h-9 rounded-lg border border-black/10 px-2 text-[11.5px]" />
              <input type="number" min="0" value={tier.hours_before ?? 0} onChange={(e) => setTier(index, { hours_before: Number(e.target.value) })} className="h-9 rounded-lg border border-black/10 px-2 text-[11.5px]" title="Hours before the job" />
              <input type="number" min="0" max="100" value={tier.fee_percent ?? 0} onChange={(e) => setTier(index, { fee_percent: Number(e.target.value) })} className="h-9 rounded-lg border border-black/10 px-2 text-[11.5px]" title="Fee percentage" />
              <button type="button" onClick={() => removeTier(index)} className="text-brand-ink/40 hover:text-red-600"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          ))}
        </div>
        <button type="button" onClick={addTier} className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand-orange"><Plus className="h-3 w-3" /> Add window</button>
        <p className="mt-1 text-[10.5px] text-brand-ink/40">Columns: label, hours before the job, fee percentage. The first matching window applies.</p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-[11.5px] font-medium text-brand-ink/60">Fee after the worker arrived (%)</label>
            <input type="number" min="0" max="100" value={settings.after_arrival_fee_percent ?? 100} onChange={(e) => update('after_arrival_fee_percent', e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-black/10 px-3 text-[12.5px]" />
          </div>
          <div>
            <label className="text-[11.5px] font-medium text-brand-ink/60">Fee after the job started (%)</label>
            <input type="number" min="0" max="100" value={settings.after_start_fee_percent ?? 100} onChange={(e) => update('after_start_fee_percent', e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-black/10 px-3 text-[12.5px]" />
          </div>
          <div>
            <label className="text-[11.5px] font-medium text-brand-ink/60">Worker reliability points per cancellation</label>
            <input type="number" min="0" value={settings.worker_cancel_penalty_points ?? 1} onChange={(e) => update('worker_cancel_penalty_points', e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-black/10 px-3 text-[12.5px]" />
          </div>
          <div>
            <label className="text-[11.5px] font-medium text-brand-ink/60">Points that trigger account review</label>
            <input type="number" min="1" value={settings.worker_cancel_restriction_threshold ?? 3} onChange={(e) => update('worker_cancel_restriction_threshold', e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-black/10 px-3 text-[12.5px]" />
          </div>
        </div>
        <p className="mt-2 text-[10.5px] leading-relaxed text-brand-ink/40">
          A fee is only ever charged where the booking's state record permits cancellation fees. Reliability points are internal and never charged as money.
        </p>
      </section>
    </>
  );
}