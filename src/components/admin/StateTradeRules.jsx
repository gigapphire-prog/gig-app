import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import TradeRuleEditor from './TradeRuleEditor';
import { verificationText, verificationTone } from '@/lib/states';

const emptyDraft = (existing = {}) => ({
  approval_status: existing.approval_status || 'pending_review',
  verification_status: existing.verification_status || 'unverified',
  license_required: Boolean(existing.license_required),
  license_name: existing.license_name || '',
  certification_required: Boolean(existing.certification_required),
  certification_name: existing.certification_name || '',
  insurance_required: Boolean(existing.insurance_required),
  insurance_minimum: existing.insurance_minimum || '',
  business_registration_required: Boolean(existing.business_registration_required),
  required_credential_types: existing.required_credential_types || [],
  worker_classification_requirements: existing.worker_classification_requirements || '',
  local_jurisdictions: existing.local_jurisdictions || '',
  local_requirements: existing.local_requirements || '',
  deposit_restrictions: existing.deposit_restrictions || '',
  cancellation_refund_requirements: existing.cancellation_refund_requirements || '',
  waiver_requirements: existing.waiver_requirements || '',
  privacy_requirements: existing.privacy_requirements || '',
  sales_tax_treatment: existing.sales_tax_treatment || '',
  legal_source: existing.legal_source || '',
  effective_date: existing.effective_date || '',
  next_review_date: existing.next_review_date || '',
  notes: existing.notes || '',
});

export default function StateTradeRules({ profile, trades, rules, onSaved }) {
  const [openTrade, setOpenTrade] = useState('');
  const [draft, setDraft] = useState({});
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const ruleFor = (trade) => rules.find((r) => r.trade === trade);

  const open = (trade) => {
    if (openTrade === trade) { setOpenTrade(''); return; }
    setDraft(emptyDraft(ruleFor(trade)));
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
                <span className="flex shrink-0 items-center gap-1">
                  {rule?.verification_status && (
                    <span className={`rounded-full border px-2 py-0.5 text-[9.5px] font-semibold ${verificationTone(rule.verification_status)}`}>{verificationText(rule.verification_status)}</span>
                  )}
                  <span className={`rounded-full border px-2 py-0.5 text-[9.5px] font-semibold ${rule?.approval_status === 'approved' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-black/10 bg-brand-mist text-brand-ink/50'}`}>
                    {status.replace(/_/g, ' ')}
                  </span>
                </span>
              </button>
              {openTrade === t.name && (
                <TradeRuleEditor
                  draft={draft}
                  setDraft={setDraft}
                  onSave={() => save(t.name)}
                  saving={busy === t.name}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}