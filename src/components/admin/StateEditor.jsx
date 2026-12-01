import { useState } from 'react';
import { Loader2, Save, ShieldCheck } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import StateRequirementFields from './StateRequirementFields';
import StateTradeRules from './StateTradeRules';
import { STATE_STATUS_ORDER, statusText, statusTone } from '@/lib/states';

export default function StateEditor({ profile, trades, rules, onSaved }) {
  const [form, setForm] = useState({
    operational_status: profile.operational_status || 'pending_legal_review',
    status_reason: profile.status_reason || '',
    last_compliance_review_date: profile.last_compliance_review_date || '',
    approved_trade_categories: profile.approved_trade_categories || [],
    admin_notes: profile.admin_notes || '',
    licensing_authority: profile.licensing_authority || '',
    required_contractor_licenses: profile.required_contractor_licenses || '',
    required_certifications: profile.required_certifications || '',
    insurance_requirements: profile.insurance_requirements || '',
    tax_business_requirements: profile.tax_business_requirements || '',
    independent_contractor_requirements: profile.independent_contractor_requirements || '',
    consumer_protection_requirements: profile.consumer_protection_requirements || '',
    privacy_requirements: profile.privacy_requirements || '',
    subscription_cancellation_requirements: profile.subscription_cancellation_requirements || '',
    local_business_requirements: profile.local_business_requirements || '',
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const toggleTrade = (name) => setForm((f) => ({
    ...f,
    approved_trade_categories: f.approved_trade_categories.includes(name)
      ? f.approved_trade_categories.filter((t) => t !== name)
      : [...f.approved_trade_categories, name],
  }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true); setMessage(''); setError('');
    try {
      const res = await base44.functions.invoke('complianceOps', {
        action: 'update_state',
        state_abbr: profile.state_abbr,
        patch: form,
      });
      if (res.data?.error) throw new Error(res.data.error);
      setMessage('Compliance profile saved and logged.');
      await onSaved();
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Could not save this state');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl border border-black/10 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-black font-display text-[12px] font-bold text-white">{profile.state_abbr}</span>
          <div>
            <p className="font-display text-[15px] font-extrabold leading-tight">{profile.state_name}</p>
            <p className="text-[10.5px] text-brand-ink/45">State compliance profile</p>
          </div>
        </div>
        <span className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold ${statusTone(form.operational_status)}`}>{statusText(form.operational_status)}</span>
      </div>

      <form onSubmit={save} className="mt-4 space-y-3">
        <div className="grid gap-2 sm:grid-cols-2">
          <div>
            <label className="text-[11px] font-medium text-brand-ink/55">Operational status</label>
            <select value={form.operational_status} onChange={(e) => set('operational_status', e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-black/10 bg-white px-2.5 text-[12px] outline-none focus:border-brand-orange">
              {STATE_STATUS_ORDER.map((s) => <option key={s} value={s}>{statusText(s)}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[11px] font-medium text-brand-ink/55">Last compliance review</label>
            <input type="date" value={form.last_compliance_review_date} onChange={(e) => set('last_compliance_review_date', e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-black/10 px-2.5 text-[12px] outline-none focus:border-brand-orange" />
          </div>
        </div>
        <div>
          <label className="text-[11px] font-medium text-brand-ink/55">Status reason / restriction scope</label>
          <input value={form.status_reason} onChange={(e) => set('status_reason', e.target.value)} placeholder="Shown to customers when a state is not open" className="mt-1 h-10 w-full rounded-lg border border-black/10 px-2.5 text-[12px] outline-none focus:border-brand-orange" />
        </div>

        <div>
          <p className="text-[11px] font-medium text-brand-ink/55">Approved trade categories</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {trades.length ? trades.map((t) => (
              <button
                type="button"
                key={t.id}
                onClick={() => toggleTrade(t.name)}
                className={`rounded-full border px-2.5 py-1 text-[10.5px] font-semibold ${form.approved_trade_categories.includes(t.name) ? 'border-brand-orange bg-orange-50 text-brand-orange' : 'border-black/10 text-brand-ink/50'}`}
              >
                {t.name}
              </button>
            )) : <p className="text-[11px] text-brand-ink/45">Add trade categories first in Trades & service areas.</p>}
          </div>
        </div>

        <StateRequirementFields form={form} onChange={set} />

        <div>
          <label className="text-[11px] font-medium text-brand-ink/55">Administrator notes</label>
          <textarea rows={3} value={form.admin_notes} onChange={(e) => set('admin_notes', e.target.value)} className="mt-1 w-full rounded-lg border border-black/10 p-2.5 text-[11.5px] outline-none focus:border-brand-orange" />
        </div>

        {message && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-[11.5px] text-emerald-700">{message}</p>}
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-[11.5px] text-red-700">{error}</p>}

        <button type="submit" disabled={saving} className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-brand-orange px-4 py-2.5 text-[12px] font-semibold text-white disabled:opacity-60">
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} Save state compliance
        </button>
        <p className="flex items-start gap-1.5 text-[10.5px] leading-relaxed text-brand-ink/40">
          <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-brand-orange" />
          Approving a state enables bookings there immediately. Only approve after the requirements above are verified by counsel.
        </p>
      </form>

      <div className="mt-5 border-t border-black/10 pt-4">
        <StateTradeRules profile={profile} trades={trades} rules={rules} onSaved={onSaved} />
      </div>
    </div>
  );
}