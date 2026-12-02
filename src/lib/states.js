export const US_STATES = [
  { abbr: 'AL', name: 'Alabama' }, { abbr: 'AK', name: 'Alaska' }, { abbr: 'AZ', name: 'Arizona' },
  { abbr: 'AR', name: 'Arkansas' }, { abbr: 'CA', name: 'California' }, { abbr: 'CO', name: 'Colorado' },
  { abbr: 'CT', name: 'Connecticut' }, { abbr: 'DE', name: 'Delaware' }, { abbr: 'DC', name: 'District of Columbia' },
  { abbr: 'FL', name: 'Florida' },
  { abbr: 'GA', name: 'Georgia' }, { abbr: 'HI', name: 'Hawaii' }, { abbr: 'ID', name: 'Idaho' },
  { abbr: 'IL', name: 'Illinois' }, { abbr: 'IN', name: 'Indiana' }, { abbr: 'IA', name: 'Iowa' },
  { abbr: 'KS', name: 'Kansas' }, { abbr: 'KY', name: 'Kentucky' }, { abbr: 'LA', name: 'Louisiana' },
  { abbr: 'ME', name: 'Maine' }, { abbr: 'MD', name: 'Maryland' }, { abbr: 'MA', name: 'Massachusetts' },
  { abbr: 'MI', name: 'Michigan' }, { abbr: 'MN', name: 'Minnesota' }, { abbr: 'MS', name: 'Mississippi' },
  { abbr: 'MO', name: 'Missouri' }, { abbr: 'MT', name: 'Montana' }, { abbr: 'NE', name: 'Nebraska' },
  { abbr: 'NV', name: 'Nevada' }, { abbr: 'NH', name: 'New Hampshire' }, { abbr: 'NJ', name: 'New Jersey' },
  { abbr: 'NM', name: 'New Mexico' }, { abbr: 'NY', name: 'New York' }, { abbr: 'NC', name: 'North Carolina' },
  { abbr: 'ND', name: 'North Dakota' }, { abbr: 'OH', name: 'Ohio' }, { abbr: 'OK', name: 'Oklahoma' },
  { abbr: 'OR', name: 'Oregon' }, { abbr: 'PA', name: 'Pennsylvania' }, { abbr: 'RI', name: 'Rhode Island' },
  { abbr: 'SC', name: 'South Carolina' }, { abbr: 'SD', name: 'South Dakota' }, { abbr: 'TN', name: 'Tennessee' },
  { abbr: 'TX', name: 'Texas' }, { abbr: 'UT', name: 'Utah' }, { abbr: 'VT', name: 'Vermont' },
  { abbr: 'VA', name: 'Virginia' }, { abbr: 'WA', name: 'Washington' }, { abbr: 'WV', name: 'West Virginia' },
  { abbr: 'WI', name: 'Wisconsin' }, { abbr: 'WY', name: 'Wyoming' },
];

export const STATE_STATUS = {
  approved: { label: 'Approved', tone: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  pending_approval: { label: 'Pending Approval', tone: 'bg-blue-50 text-blue-700 border-blue-200' },
  pending_review: { label: 'Pending Review', tone: 'bg-amber-50 text-amber-700 border-amber-200' },
  pending_legal_review: { label: 'Pending Legal Review', tone: 'bg-amber-50 text-amber-700 border-amber-200' },
  restricted: { label: 'Restricted', tone: 'bg-orange-50 text-orange-700 border-orange-200' },
  disabled: { label: 'Disabled', tone: 'bg-black/5 text-brand-ink/50 border-black/10' },
  not_configured: { label: 'Not Configured', tone: 'bg-black/5 text-brand-ink/50 border-black/10' },
  unknown: { label: 'Not Checked', tone: 'bg-black/5 text-brand-ink/50 border-black/10' },
};

export const STATE_STATUS_ORDER = ['approved', 'pending_approval', 'pending_legal_review', 'restricted', 'disabled'];

export const VERIFICATION_STATUS = {
  unverified: { label: 'Unverified', tone: 'bg-black/5 text-brand-ink/50 border-black/10' },
  pending_legal_review: { label: 'Pending Legal Review', tone: 'bg-amber-50 text-amber-700 border-amber-200' },
  verified: { label: 'Verified', tone: 'bg-blue-50 text-blue-700 border-blue-200' },
  approved: { label: 'Approved', tone: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
};

export const VERIFICATION_ORDER = ['unverified', 'pending_legal_review', 'verified', 'approved'];

export const POLICY_LABELS = {
  not_reviewed: 'Not reviewed',
  permitted: 'Permitted',
  restricted: 'Restricted',
  prohibited: 'Not permitted',
  required: 'Required',
  documented: 'Documented',
};

export const POLICY_TONES = {
  not_reviewed: 'bg-black/5 text-brand-ink/50 border-black/10',
  permitted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  restricted: 'bg-amber-50 text-amber-700 border-amber-200',
  prohibited: 'bg-red-50 text-red-700 border-red-200',
  required: 'bg-blue-50 text-blue-700 border-blue-200',
  documented: 'bg-blue-50 text-blue-700 border-blue-200',
};

export const POLICY_OPTIONS = ['not_reviewed', 'permitted', 'restricted', 'prohibited'];
export const ESIGNATURE_OPTIONS = ['not_reviewed', 'permitted', 'required', 'prohibited'];

// Every requirement an administrator must document before a state can be approved.
export const REQUIRED_PROFILE_FIELDS = [
  { key: 'state_local_licensing', label: 'State & local licensing' },
  { key: 'required_contractor_licenses', label: 'Contractor licensing' },
  { key: 'required_certifications', label: 'Trade certifications' },
  { key: 'trade_specific_regulations', label: 'Trade-specific regulations' },
  { key: 'worker_classification_requirements', label: 'Worker classification' },
  { key: 'business_registration_requirements', label: 'Business registration' },
  { key: 'sales_tax_service_rules', label: 'Sales & service tax' },
  { key: 'insurance_requirements', label: 'Insurance' },
  { key: 'consumer_protection_requirements', label: 'Consumer protection' },
  { key: 'deposit_payment_restrictions', label: 'Deposit & payment restrictions' },
  { key: 'cancellation_refund_requirements', label: 'Cancellation & refunds' },
  { key: 'waiver_contract_requirements', label: 'Waivers & contract enforceability' },
  { key: 'privacy_requirements', label: 'Privacy & data protection' },
  { key: 'federal_regulations', label: 'Applicable federal regulations' },
];

export function stateName(abbr) {
  return US_STATES.find((s) => s.abbr === String(abbr || '').toUpperCase())?.name || abbr || '';
}

export function statusTone(status) {
  return STATE_STATUS[status]?.tone || STATE_STATUS.unknown.tone;
}

export function statusText(status) {
  return STATE_STATUS[status]?.label || 'Pending Legal Review';
}

export function verificationText(status) {
  return VERIFICATION_STATUS[status]?.label || 'Unverified';
}

export function verificationTone(status) {
  return VERIFICATION_STATUS[status]?.tone || VERIFICATION_STATUS.unverified.tone;
}

export function policyText(status) {
  return POLICY_LABELS[status] || 'Not reviewed';
}

export function policyTone(status) {
  return POLICY_TONES[status] || POLICY_TONES.not_reviewed;
}

export function missingRequirements(profile) {
  if (!profile) return REQUIRED_PROFILE_FIELDS.map((f) => f.label);
  return REQUIRED_PROFILE_FIELDS.filter((f) => !String(profile[f.key] || '').trim()).map((f) => f.label);
}

export function daysUntil(dateStr) {
  if (!dateStr) return null;
  const target = new Date(`${String(dateStr).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((target - start) / 86400000);
}