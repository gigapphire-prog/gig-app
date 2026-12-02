import { VERIFICATION_ORDER, verificationText, POLICY_OPTIONS, ESIGNATURE_OPTIONS, policyText } from '@/lib/states';

const POLICY_FIELDS = [
  { key: 'deposit_policy', label: 'Deposit policy' },
  { key: 'cancellation_fee_policy', label: 'Cancellation fee policy' },
  { key: 'refund_policy', label: 'Refund policy' },
  { key: 'waiver_policy', label: 'Waiver policy' },
];

export default function LegalReviewFields({ form, onChange }) {
  return (
    <div className="rounded-lg border border-black/10 bg-brand-mist/40 p-3">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-ink/45">Legal verification & customer protection</p>
      <p className="mt-1 text-[10.5px] leading-relaxed text-brand-ink/50">
        Record where the requirement came from and when it was verified. A state cannot be approved while its requirements are unverified.
      </p>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <div>
          <label className="text-[11px] font-medium text-brand-ink/55">Verification status</label>
          <select value={form.verification_status || 'unverified'} onChange={(e) => onChange('verification_status', e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-black/10 bg-white px-2.5 text-[12px] outline-none focus:border-brand-orange">
            {VERIFICATION_ORDER.map((v) => <option key={v} value={v}>{verificationText(v)}</option>)}
          </select>
        </div>
        <div>
          <label className="text-[11px] font-medium text-brand-ink/55">Source of legal information</label>
          <input value={form.legal_source || ''} onChange={(e) => onChange('legal_source', e.target.value)} placeholder="Statute, agency page or counsel memo" className="mt-1 h-10 w-full rounded-lg border border-black/10 px-2.5 text-[12px] outline-none focus:border-brand-orange" />
        </div>
        <div>
          <label className="text-[11px] font-medium text-brand-ink/55">Effective date</label>
          <input type="date" value={form.effective_date || ''} onChange={(e) => onChange('effective_date', e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-black/10 px-2.5 text-[12px] outline-none focus:border-brand-orange" />
        </div>
        <div>
          <label className="text-[11px] font-medium text-brand-ink/55">Next review date</label>
          <input type="date" value={form.next_review_date || ''} onChange={(e) => onChange('next_review_date', e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-black/10 px-2.5 text-[12px] outline-none focus:border-brand-orange" />
        </div>
        <div>
          <label className="text-[11px] font-medium text-brand-ink/55">Verified by</label>
          <input value={form.verified_by || ''} onChange={(e) => onChange('verified_by', e.target.value)} placeholder="Set automatically on verification" className="mt-1 h-10 w-full rounded-lg border border-black/10 px-2.5 text-[12px] outline-none focus:border-brand-orange" />
        </div>
        <div>
          <label className="text-[11px] font-medium text-brand-ink/55">Verified date</label>
          <input type="date" value={form.verified_date || ''} onChange={(e) => onChange('verified_date', e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-black/10 px-2.5 text-[12px] outline-none focus:border-brand-orange" />
        </div>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {POLICY_FIELDS.map((f) => (
          <div key={f.key}>
            <label className="text-[11px] font-medium text-brand-ink/55">{f.label}</label>
            <select value={form[f.key] || 'not_reviewed'} onChange={(e) => onChange(f.key, e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-black/10 bg-white px-2.5 text-[12px] outline-none focus:border-brand-orange">
              {POLICY_OPTIONS.map((v) => <option key={v} value={v}>{policyText(v)}</option>)}
            </select>
          </div>
        ))}
        <div>
          <label className="text-[11px] font-medium text-brand-ink/55">Electronic signatures</label>
          <select value={form.esignature_policy || 'not_reviewed'} onChange={(e) => onChange('esignature_policy', e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-black/10 bg-white px-2.5 text-[12px] outline-none focus:border-brand-orange">
            {ESIGNATURE_OPTIONS.map((v) => <option key={v} value={v}>{policyText(v)}</option>)}
          </select>
        </div>
      </div>

      <div className="mt-3">
        <label className="text-[11px] font-medium text-brand-ink/55">Upcoming regulatory changes</label>
        <textarea rows={2} value={form.regulatory_watch || ''} onChange={(e) => onChange('regulatory_watch', e.target.value)} placeholder="Pending bills, effective dates or rule changes to watch" className="mt-1 w-full rounded-lg border border-black/10 p-2.5 text-[11.5px] outline-none focus:border-brand-orange" />
      </div>
    </div>
  );
}