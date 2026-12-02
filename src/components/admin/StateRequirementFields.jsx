export const STATE_REQUIREMENT_FIELDS = [
  { key: 'state_local_licensing', label: 'State & local licensing', placeholder: 'State and local licensing laws that apply to GIG work' },
  { key: 'required_contractor_licenses', label: 'Contractor licensing', placeholder: 'Contractor license types and classes required' },
  { key: 'required_certifications', label: 'Trade certifications', placeholder: 'Certifications a worker must hold' },
  { key: 'trade_specific_regulations', label: 'Trade-specific regulations', placeholder: 'Rules that apply to specific trades' },
  { key: 'worker_classification_requirements', label: 'Worker classification', placeholder: 'Employee vs contractor tests and requirements' },
  { key: 'business_registration_requirements', label: 'Business registration', placeholder: 'Entity registration, permits, registrations' },
  { key: 'sales_tax_service_rules', label: 'Sales & service tax', placeholder: 'Sales tax, service tax and marketplace rules' },
  { key: 'insurance_requirements', label: 'Insurance', placeholder: 'General liability, workers comp, minimum limits' },
  { key: 'consumer_protection_requirements', label: 'Consumer protection', placeholder: 'Home improvement contracts, notice periods, consumer rights' },
  { key: 'deposit_payment_restrictions', label: 'Deposit & payment restrictions', placeholder: 'Deposit limits, escrow, payment timing rules' },
  { key: 'cancellation_refund_requirements', label: 'Cancellation & refunds', placeholder: 'Cancellation windows, refund rights, cooling-off periods' },
  { key: 'waiver_contract_requirements', label: 'Waivers & contract enforceability', placeholder: 'Waiver limits, required disclosures, signature rules' },
  { key: 'privacy_requirements', label: 'Privacy & data protection', placeholder: 'State privacy statutes that apply to GIG' },
  { key: 'subscription_cancellation_requirements', label: 'Subscription & auto-renewal', placeholder: 'Auto-renewal and cancellation rules' },
  { key: 'federal_regulations', label: 'Applicable federal regulations', placeholder: 'Federal rules that also apply' },
  { key: 'local_business_requirements', label: 'Local business requirements', placeholder: 'City or county registration requirements' },
  { key: 'licensing_authority', label: 'Licensing authority', placeholder: 'State agency that issues contractor licenses' },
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