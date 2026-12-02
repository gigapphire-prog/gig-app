import { Loader2, Save } from 'lucide-react';
import { VERIFICATION_ORDER, verificationText } from '@/lib/states';

const RULE_STATUS = ['pending_review', 'pending_approval', 'approved', 'restricted', 'disabled'];
const CREDENTIAL_TYPES = ['license', 'certification', 'insurance', 'business', 'identity'];

const TEXT_FIELDS = [
  { key: 'worker_classification_requirements', label: 'Worker classification', placeholder: 'Classification rules for this trade' },
  { key: 'local_jurisdictions', label: 'City / county rules', placeholder: 'Jurisdictions with their own requirements' },
  { key: 'local_requirements', label: 'Local requirements', placeholder: 'City or county licensing details' },
  { key: 'deposit_restrictions', label: 'Deposit restrictions', placeholder: 'Deposit limits or prohibitions' },
  { key: 'cancellation_refund_requirements', label: 'Cancellation & refunds', placeholder: 'Trade-specific cancellation rules' },
  { key: 'waiver_requirements', label: 'Waiver requirements', placeholder: 'Required disclosures or waiver limits' },
  { key: 'privacy_requirements', label: 'Privacy requirements', placeholder: 'Data handling rules for this work' },
  { key: 'sales_tax_treatment', label: 'Sales tax treatment', placeholder: 'How this service is taxed' },
];

export default function TradeRuleEditor({ draft, setDraft, onSave, saving }) {
  const set = (key, value) => setDraft((d) => ({ ...d, [key]: value }));
  const toggleType = (type) => setDraft((d) => {
    const list = Array.isArray(d.required_credential_types) ? d.required_credential_types : [];
    return { ...d, required_credential_types: list.includes(type) ? list.filter((t) => t !== type) : [...list, type] };
  });
  const types = Array.isArray(draft.required_credential_types) ? draft.required_credential_types : [];

  return (
    <div className="border-t border-black/5 p-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <div>
          <label className="text-[10.5px] text-brand-ink/50">Approval status</label>
          <select value={draft.approval_status} onChange={(e) => set('approval_status', e.target.value)} className="mt-0.5 h-9 w-full rounded-lg border border-black/10 bg-white px-2 text-[11.5px] outline-none focus:border-brand-orange">
            {RULE_STATUS.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <div>
          <label className="text-[10.5px] text-brand-ink/50">Verification status</label>
          <select value={draft.verification_status || 'unverified'} onChange={(e) => set('verification_status', e.target.value)} className="mt-0.5 h-9 w-full rounded-lg border border-black/10 bg-white px-2 text-[11.5px] outline-none focus:border-brand-orange">
            {VERIFICATION_ORDER.map((v) => <option key={v} value={v}>{verificationText(v)}</option>)}
          </select>
        </div>
        <div>
          <label className="text-[10.5px] text-brand-ink/50">License name</label>
          <input value={draft.license_name || ''} onChange={(e) => set('license_name', e.target.value)} placeholder="e.g. state license class" className="mt-0.5 h-9 w-full rounded-lg border border-black/10 px-2 text-[11.5px] outline-none focus:border-brand-orange" />
        </div>
        <div>
          <label className="text-[10.5px] text-brand-ink/50">Certification name</label>
          <input value={draft.certification_name || ''} onChange={(e) => set('certification_name', e.target.value)} placeholder="e.g. EPA 608" className="mt-0.5 h-9 w-full rounded-lg border border-black/10 px-2 text-[11.5px] outline-none focus:border-brand-orange" />
        </div>
        <div>
          <label className="text-[10.5px] text-brand-ink/50">Insurance minimum</label>
          <input value={draft.insurance_minimum || ''} onChange={(e) => set('insurance_minimum', e.target.value)} placeholder="e.g. per state requirement" className="mt-0.5 h-9 w-full rounded-lg border border-black/10 px-2 text-[11.5px] outline-none focus:border-brand-orange" />
        </div>
        <div>
          <label className="text-[10.5px] text-brand-ink/50">Source of legal information</label>
          <input value={draft.legal_source || ''} onChange={(e) => set('legal_source', e.target.value)} placeholder="Statute or agency page" className="mt-0.5 h-9 w-full rounded-lg border border-black/10 px-2 text-[11.5px] outline-none focus:border-brand-orange" />
        </div>
        <div>
          <label className="text-[10.5px] text-brand-ink/50">Effective date</label>
          <input type="date" value={draft.effective_date || ''} onChange={(e) => set('effective_date', e.target.value)} className="mt-0.5 h-9 w-full rounded-lg border border-black/10 px-2 text-[11.5px] outline-none focus:border-brand-orange" />
        </div>
        <div>
          <label className="text-[10.5px] text-brand-ink/50">Next review date</label>
          <input type="date" value={draft.next_review_date || ''} onChange={(e) => set('next_review_date', e.target.value)} className="mt-0.5 h-9 w-full rounded-lg border border-black/10 px-2 text-[11.5px] outline-none focus:border-brand-orange" />
        </div>
      </div>

      <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-brand-ink/60">
        <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={Boolean(draft.license_required)} onChange={(e) => set('license_required', e.target.checked)} className="h-3.5 w-3.5 accent-[#FF6B00]" /> License required</label>
        <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={Boolean(draft.certification_required)} onChange={(e) => set('certification_required', e.target.checked)} className="h-3.5 w-3.5 accent-[#FF6B00]" /> Certification required</label>
        <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={Boolean(draft.insurance_required)} onChange={(e) => set('insurance_required', e.target.checked)} className="h-3.5 w-3.5 accent-[#FF6B00]" /> Insurance required</label>
        <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={Boolean(draft.business_registration_required)} onChange={(e) => set('business_registration_required', e.target.checked)} className="h-3.5 w-3.5 accent-[#FF6B00]" /> Business registration required</label>
      </div>

      <div className="mt-2">
        <p className="text-[10.5px] text-brand-ink/50">Documents the worker must hold (approved and unexpired)</p>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {CREDENTIAL_TYPES.map((type) => (
            <button key={type} type="button" onClick={() => toggleType(type)} className={`rounded-full border px-2.5 py-1 text-[10.5px] font-semibold capitalize ${types.includes(type) ? 'border-brand-orange bg-orange-50 text-brand-orange' : 'border-black/10 text-brand-ink/50'}`}>
              {type}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-2 grid gap-2">
        {TEXT_FIELDS.map((f) => (
          <div key={f.key}>
            <label className="text-[10.5px] text-brand-ink/50">{f.label}</label>
            <textarea rows={2} value={draft[f.key] || ''} onChange={(e) => set(f.key, e.target.value)} placeholder={f.placeholder} className="mt-0.5 w-full rounded-lg border border-black/10 p-2 text-[11.5px] outline-none focus:border-brand-orange" />
          </div>
        ))}
        <div>
          <label className="text-[10.5px] text-brand-ink/50">Notes</label>
          <textarea rows={2} value={draft.notes || ''} onChange={(e) => set('notes', e.target.value)} className="mt-0.5 w-full rounded-lg border border-black/10 p-2 text-[11.5px] outline-none focus:border-brand-orange" />
        </div>
      </div>

      <button type="button" onClick={onSave} disabled={saving} className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-brand-black px-3 py-1.5 text-[11px] font-semibold text-white disabled:opacity-60">
        {saving ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />} Save trade rule
      </button>
    </div>
  );
}