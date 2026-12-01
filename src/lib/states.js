export const US_STATES = [
  { abbr: 'AL', name: 'Alabama' }, { abbr: 'AK', name: 'Alaska' }, { abbr: 'AZ', name: 'Arizona' },
  { abbr: 'AR', name: 'Arkansas' }, { abbr: 'CA', name: 'California' }, { abbr: 'CO', name: 'Colorado' },
  { abbr: 'CT', name: 'Connecticut' }, { abbr: 'DE', name: 'Delaware' }, { abbr: 'FL', name: 'Florida' },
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
  pending_legal_review: { label: 'Pending Legal Review', tone: 'bg-amber-50 text-amber-700 border-amber-200' },
  restricted: { label: 'Restricted', tone: 'bg-orange-50 text-orange-700 border-orange-200' },
  disabled: { label: 'Disabled', tone: 'bg-black/5 text-brand-ink/50 border-black/10' },
  not_configured: { label: 'Not Configured', tone: 'bg-black/5 text-brand-ink/50 border-black/10' },
  unknown: { label: 'Not Checked', tone: 'bg-black/5 text-brand-ink/50 border-black/10' },
};

export const STATE_STATUS_ORDER = ['approved', 'pending_approval', 'pending_legal_review', 'restricted', 'disabled'];

export function stateName(abbr) {
  return US_STATES.find((s) => s.abbr === String(abbr || '').toUpperCase())?.name || abbr || '';
}

export function statusTone(status) {
  return STATE_STATUS[status]?.tone || STATE_STATUS.unknown.tone;
}

export function statusText(status) {
  return STATE_STATUS[status]?.label || 'Pending Legal Review';
}