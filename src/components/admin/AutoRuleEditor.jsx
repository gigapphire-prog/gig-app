import { useState } from 'react';
import { Loader2, X } from 'lucide-react';
import StateSelect from '@/components/gig/StateSelect';
import { AUTO_SERVICES } from '@/lib/automotive';
import { stateName } from '@/lib/states';

const BLANK = {
  country: 'US', state_abbr: '', state_name: '', county: '', city: '', service: 'all',
  requirement_type: 'individual_license', credential_name: '', requirement_reason: '', issuing_agency: '',
  application_url: '', verification_url: '', required_documents: '', expiration_required: false,
  applies_to_modes: ['both'], verification_status: 'pending_legal_review', official_source: '',
  effective_date: '', last_verified_date: '', next_review_date: '', pending_changes: '', notes: '', active: true,
};

const TYPES = [
  { key: 'business_license', label: 'Business license' },
  { key: 'facility_registration', label: 'Facility registration' },
  { key: 'individual_license', label: 'Individual license' },
  { key: 'certification', label: 'Certification' },
  { key: 'local_permit', label: 'Local permit' },
  { key: 'insurance', label: 'Insurance required by law' },
  { key: 'mobile_requirement', label: 'Mobile mechanic requirement' },
  { key: 'other', label: 'Other requirement' },
];

const STATUSES = [
  { key: 'unverified', label: 'Unverified' },
  { key: 'pending_legal_review', label: 'Pending legal review' },
  { key: 'verified', label: 'Verified' },
  { key: 'rejected', label: 'Rejected / not required' },
];

export default function AutoRuleEditor({ rule, onSave, onClose, saving }) {
  const [form, setForm] = useState({ ...BLANK, ...(rule || {}) });
  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const toggleMode = (mode) =>
    update('applies_to_modes', form.applies_to_modes.includes(mode) ? form.applies_to_modes.filter((m) => m !== mode) : [...form.applies_to_modes, mode]);

  const submit = (e) => {
    e.preventDefault();
    onSave({ ...form, state_name: form.state_abbr ? stateName(form.state_abbr) : 'Federal' });
  };

  const input = 'mt-1 h-10 w-full rounded-lg border border-black/10 px-3 text-[12.5px] outline-none focus:border-brand-orange';

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4">
      <form onSubmit={submit} className="my-8 w-full max-w-2xl rounded-xl bg-white p-5 shadow-xl">
        <div className="flex items-start justify-between">
          <div>
            <p className="font-display text-[15px] font-extrabold">{rule?.id ? 'Edit licensing rule' : 'New licensing rule'}</p>
            <p className="mt-1 text-[11.5px] text-brand-ink/55">Leave the state blank for a federal rule that applies in every state.</p>
          </div>
          <button type="button" onClick={onClose} className="text-brand-ink/40"><X className="h-4 w-4" /></button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-[11.5px] font-medium text-brand-ink/60">State</label>
            <div className="mt-1"><StateSelect value={form.state_abbr} onChange={(v) => update('state_abbr', v)} placeholder="All states (federal rule)" /></div>
          </div>
          <div>
            <label className="text-[11.5px] font-medium text-brand-ink/60">Service</label>
            <select value={form.service} onChange={(e) => update('service', e.target.value)} className={input}>
              <option value="all">All automotive services</option>
              {AUTO_SERVICES.map((s) => <option key={s.slug} value={s.slug}>{s.label}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[11.5px] font-medium text-brand-ink/60">County (optional)</label>
            <input value={form.county} onChange={(e) => update('county', e.target.value)} className={input} />
          </div>
          <div>
            <label className="text-[11.5px] font-medium text-brand-ink/60">City (optional)</label>
            <input value={form.city} onChange={(e) => update('city', e.target.value)} className={input} />
          </div>
          <div>
            <label className="text-[11.5px] font-medium text-brand-ink/60">Requirement type</label>
            <select value={form.requirement_type} onChange={(e) => update('requirement_type', e.target.value)} className={input}>
              {TYPES.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[11.5px] font-medium text-brand-ink/60">Credential name</label>
            <input required value={form.credential_name} onChange={(e) => update('credential_name', e.target.value)} placeholder="Exact name of the license or certificate" className={input} />
          </div>
          <div className="sm:col-span-2">
            <label className="text-[11.5px] font-medium text-brand-ink/60">Why it is required</label>
            <textarea rows={2} value={form.requirement_reason} onChange={(e) => update('requirement_reason', e.target.value)} className="mt-1 w-full rounded-lg border border-black/10 p-3 text-[12.5px] outline-none focus:border-brand-orange" />
          </div>
          <div>
            <label className="text-[11.5px] font-medium text-brand-ink/60">Government agency</label>
            <input value={form.issuing_agency} onChange={(e) => update('issuing_agency', e.target.value)} className={input} />
          </div>
          <div>
            <label className="text-[11.5px] font-medium text-brand-ink/60">Required documents</label>
            <input value={form.required_documents} onChange={(e) => update('required_documents', e.target.value)} className={input} />
          </div>
          <div>
            <label className="text-[11.5px] font-medium text-brand-ink/60">Application link</label>
            <input value={form.application_url} onChange={(e) => update('application_url', e.target.value)} className={input} />
          </div>
          <div>
            <label className="text-[11.5px] font-medium text-brand-ink/60">Verification link</label>
            <input value={form.verification_url} onChange={(e) => update('verification_url', e.target.value)} className={input} />
          </div>
          <div>
            <label className="text-[11.5px] font-medium text-brand-ink/60">Official government source</label>
            <input value={form.official_source} onChange={(e) => update('official_source', e.target.value)} className={input} />
          </div>
          <div>
            <label className="text-[11.5px] font-medium text-brand-ink/60">Verification status</label>
            <select value={form.verification_status} onChange={(e) => update('verification_status', e.target.value)} className={input}>
              {STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[11.5px] font-medium text-brand-ink/60">Regulatory effective date</label>
            <input type="date" value={form.effective_date} onChange={(e) => update('effective_date', e.target.value)} className={input} />
          </div>
          <div>
            <label className="text-[11.5px] font-medium text-brand-ink/60">Last verified date</label>
            <input type="date" value={form.last_verified_date} onChange={(e) => update('last_verified_date', e.target.value)} className={input} />
          </div>
          <div>
            <label className="text-[11.5px] font-medium text-brand-ink/60">Next review date</label>
            <input type="date" value={form.next_review_date} onChange={(e) => update('next_review_date', e.target.value)} className={input} />
          </div>
          <div className="sm:col-span-2">
            <label className="text-[11.5px] font-medium text-brand-ink/60">Pending changes</label>
            <input value={form.pending_changes} onChange={(e) => update('pending_changes', e.target.value)} placeholder="Any announced but not yet effective change" className={input} />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <span className="text-[11.5px] font-medium text-brand-ink/60">Applies to:</span>
          {[
            { key: 'mobile', label: 'Mobile' },
            { key: 'shop', label: 'Fixed shop' },
            { key: 'both', label: 'Both' },
          ].map((m) => (
            <button key={m.key} type="button" onClick={() => toggleMode(m.key)} className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${form.applies_to_modes.includes(m.key) ? 'border-brand-orange bg-brand-orange text-white' : 'border-black/15 text-brand-ink/60'}`}>
              {m.label}
            </button>
          ))}
          <label className="ml-auto inline-flex items-center gap-1.5 text-[11.5px] text-brand-ink/60">
            <input type="checkbox" checked={form.expiration_required} onChange={(e) => update('expiration_required', e.target.checked)} /> Expiration date required
          </label>
          <label className="inline-flex items-center gap-1.5 text-[11.5px] text-brand-ink/60">
            <input type="checkbox" checked={form.active} onChange={(e) => update('active', e.target.checked)} /> Active
          </label>
        </div>

        <div className="mt-4 flex items-center gap-2">
          <button type="submit" disabled={saving} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-black px-3.5 text-[12px] font-semibold text-white disabled:opacity-40">
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Save rule & recalculate
          </button>
          <button type="button" onClick={onClose} className="h-9 rounded-lg border border-black/10 px-3.5 text-[12px] font-semibold text-brand-ink/60">Cancel</button>
        </div>
      </form>
    </div>
  );
}