export const STATE_REQUIREMENT_FIELDS = [
  { key: 'licensing_authority', label: 'Licensing authority', placeholder: 'State agency that issues contractor licenses' },
  { key: 'required_contractor_licenses', label: 'Required contractor licenses', placeholder: 'License types required for GIG work' },
  { key: 'required_certifications', label: 'Required certifications', placeholder: 'Trade certifications required by the state' },
  { key: 'insurance_requirements', label: 'Insurance requirements', placeholder: 'General liability, workers comp, minimum limits' },
  { key: 'tax_business_requirements', label: 'Tax & business registration', placeholder: 'State tax registration, business filings' },
  { key: 'independent_contractor_requirements', label: 'Independent contractor rules', placeholder: 'ABC test or state-specific classification rules' },
  { key: 'consumer_protection_requirements', label: 'Consumer protection', placeholder: 'Home improvement contracts, notice periods' },
  { key: 'privacy_requirements', label: 'Privacy requirements', placeholder: 'State privacy statutes that apply to GIG' },
  { key: 'subscription_cancellation_requirements', label: 'Subscription & cancellation laws', placeholder: 'Auto-renewal and cancellation rules' },
  { key: 'local_business_requirements', label: 'Local business requirements', placeholder: 'City or county registration requirements' },
];

export default function StateRequirementFields({ form, onChange }) {
  return (
    <div className="grid gap-3">
      {STATE_REQUIREMENT_FIELDS.map((f) => (
        <div key={f.key}>
          <label className="text-[11px] font-medium text-brand-ink/55">{f.label}</label>
          <textarea
            rows={2}
            value={form[f.key] || ''}
            onChange={(e) => onChange(f.key, e.target.value)}
            placeholder={f.placeholder}
            className="mt-1 w-full rounded-lg border border-black/10 p-2.5 text-[11.5px] outline-none focus:border-brand-orange"
          />
        </div>
      ))}
    </div>
  );
}