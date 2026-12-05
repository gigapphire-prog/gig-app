export const AUTO_SERVICES = [
  { slug: 'oil_change', label: 'Oil & filter change', group: 'Maintenance' },
  { slug: 'battery_replacement', label: 'Battery replacement', group: 'Maintenance' },
  { slug: 'brake_repair', label: 'Brake repair & replacement', group: 'Brakes' },
  { slug: 'tire_service', label: 'Tire service', group: 'Tires' },
  { slug: 'ac_repair', label: 'A/C diagnostics & repair', group: 'Climate control' },
  { slug: 'ac_recharge', label: 'A/C refrigerant recharge', group: 'Climate control' },
  { slug: 'engine_diagnostics', label: 'Engine diagnostics', group: 'Diagnostics' },
  { slug: 'electrical_repair', label: 'Electrical repair', group: 'Electrical' },
  { slug: 'transmission_repair', label: 'Transmission repair', group: 'Drivetrain' },
  { slug: 'suspension_repair', label: 'Suspension & steering', group: 'Chassis' },
  { slug: 'body_work', label: 'Body & paint', group: 'Body' },
  { slug: 'glass_repair', label: 'Glass repair & replacement', group: 'Body' },
  { slug: 'ev_high_voltage', label: 'EV high-voltage service', group: 'Electric vehicles' },
  { slug: 'mobile_roadside', label: 'Mobile / roadside repair', group: 'Mobile' },
  { slug: 'inspection', label: 'Safety & emissions inspection', group: 'Inspection' },
];

export const AUTO_TRADE = 'Automotive';

export const serviceLabel = (slug) => AUTO_SERVICES.find((s) => s.slug === slug)?.label || slug || '';

export const SERVICE_STATUS = {
  eligible: { label: 'Eligible', tone: 'green' },
  no_requirement_identified: { label: 'No specific license identified', tone: 'gray' },
  license_required: { label: 'License required', tone: 'orange' },
  registration_required: { label: 'Registration required', tone: 'orange' },
  certification_required: { label: 'Certification required', tone: 'orange' },
  local_permit_required: { label: 'Local permit required', tone: 'yellow' },
  insurance_required: { label: 'Insurance required by law', tone: 'yellow' },
  additional_verification_required: { label: 'Additional verification required', tone: 'purple' },
};

export const REQUIREMENT_STATE = {
  met: { label: 'On file', tone: 'green' },
  missing: { label: 'Missing', tone: 'red' },
  expired: { label: 'Expired', tone: 'orange' },
};

export const TONE_CLASS = {
  green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  orange: 'bg-orange-50 text-orange-700 border-orange-200',
  yellow: 'bg-amber-50 text-amber-700 border-amber-200',
  purple: 'bg-violet-50 text-violet-700 border-violet-200',
  red: 'bg-red-50 text-red-700 border-red-200',
  gray: 'bg-black/5 text-brand-ink/60 border-black/10',
};

export const REQUIREMENT_TYPE_LABEL = {
  business_license: 'Business license',
  facility_registration: 'Facility registration',
  individual_license: 'Individual license',
  certification: 'Certification',
  local_permit: 'Local permit',
  insurance: 'Insurance',
  mobile_requirement: 'Mobile requirement',
  other: 'Other requirement',
};