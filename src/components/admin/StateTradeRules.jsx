import { useState } from 'react';
import { Loader2, Save } from 'lucide-react';
import { base44 } from '@/api/base44Client';

const RULE_STATUS = ['pending_review', 'pending_approval', 'approved', 'restricted', 'disabled'];

export default function StateTradeRules({ profile, trades, rules, onSaved }) {
  const [openTrade, setOpenTrade] = useState('');
  const [draft, setDraft] = useState({});
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const ruleFor = (trade) => rules.find((r) => r.trade === trade);

  const open = (trade) => {
    if (openTrade === trade) { setOpenTrade(''); return; }
    const existing = ruleFor(trade) || {};
    setDraft({
      approval_status: existing.approval_status || 'pending_review',
      license_required: Boolean(existing.license_required),
      license_name: existing.license_name || '',
      certification_required: Boolean(existing.certification_required),
      certification_name: existing.certification_name || '',
      insurance_required: Boolean(existing.insurance_required),
      insurance_minimum: existing.insurance_minimum || '',
      local_requirements: existing.local_requirements || '',
      notes: existing.notes || '',
    });
    setOpenTrade(trade);
  };

  const save = async (trade) => {
    setBusy(trade); setError('');
    try {
      const res = await base44.functions.invoke('complianceOps', {
        action: 'upsert_trade_rule',
        state_abbr: profile.state_abbr,
        trade,
        patch: { ...draft, last_reviewed_date: new Date().toISOString().slice(0, 10) },
      });
      if (res.data?.error) throw new Error(res.data.error);
      setOpenTrade('');
      await onSaved();
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Could not save this trade rule');
    } finally {
      setBusy('');
    }
  };

  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-ink/45">Trade-specific requirements</p>
      {error && <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-[11.5px] text-red-700">{error}</p>}
      <div className="mt-2 space-y-1.5">
        {trades.map((t) => {
          const rule = ruleFor(t.name);
          const status = rule?.approval_status || 'not set';
          return (
            <div key={t.id} className="rounded-lg border border-black/10">
              <button type="button" onClick={() => open(t.name)} className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left">
                <span className="text-[12px] font-medium">{t.name}</span>
                <span className={`rounded-full border px-2 py-0.5 text-[9.5px] font-semibold ${rule?.approval_status === 'approved' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-black/10 bg-brand-mist text-brand-ink/50'}`}>
                  {status.replace(/_/g, ' ')}
                </span>
              </button>
              {openTrade === t.name && (
                <div className="border-t border-black/5 p-3">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <label className="text-[10.5px] text-brand-ink/50">Approval status</label>
                      <select value={draft.approval_status} onChange={(e) => setDraft((d) => ({ ...d, approval_status: e.target.value }))} className="mt-0.5 h-9 w-full rounded-lg border border-black/10 bg-white px-2 text-[11.5px] outline-none focus:border-brand-orange">
                        {RULE_STATUS.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-[10.5px] text-brand-ink/50">License name</label>
                      <input value={draft.license_name} onChange={(e) => setDraft((d) => ({ ...d, license_name: e.target.value }))} placeholder="e.g. state license class" className="mt-0.5 h-9 w-full rounded-lg border border-black/10 px-2 text-[11.5px] outline-none focus:border-brand-orange" />
                    </div>
                    <div>
                      <label className="text-[10.5px] text-brand-ink/50">Insurance minimum</label>
                      <input value={draft.insurance_minimum} onChange={(e) => setDraft((d) => ({ ...d, insurance_minimum: e.target.value }))} placeholder="e.g. per state requirement" className="mt-0.5 h-9 w-full rounded-lg border border-black/10 px-2 text-[11.5px] outline-none focus:border-brand-orange" />
                    </div>
                    <div>
                      <label className="text-[10.5px] text-brand-ink/50">Local requirements</label>
                      <input value={draft.local_requirements} onChange={(e) => setDraft((d) => ({ ...d, local_requirements: e.target.value }))} placeholder="City or county rules" className="mt-0.5 h-9 w-full rounded-lg border border-black/10 px-2 text-[11.5px] outline-none focus:border-brand-orange" />
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-brand-ink/60">
                    <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={draft.license_required} onChange={(e) => setDraft((d) => ({ ...d, license_required: e.target.checked }))} className="h-3.5 w-3.5 accent-[#FF6B00]" /> License required</label>
                    <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={draft.certification_required} onChange={(e) => setDraft((d) => ({ ...d, certification_required: e.target.checked }))} className="h-4 w-4 accent-[#FF6B00]" /> Certification required</label>
                    <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={draft.insurance_required} onChange={(e) => setDraft((d) => ({ ...d, insurance_required: e.target.checked }))} className="h-4 w-4 accent-[#FF6B00]" /> Insurance required</label>
                  </div>
                  <button type="button" onClick={() => save(t.name)} disabled={busy === t.name} className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-brand-black px-3 py-1.5 text-[11px] font-semibold text-white disabled:opacity-60">
                    {busy === t.name ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />} Save trade rule
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}