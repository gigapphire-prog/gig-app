const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));

export const AUTO_TRADE = 'Automotive';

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

export function serviceLabel(slug) {
  return AUTO_SERVICES.find((s) => s.slug === slug)?.label || slug || '';
}

// Each requirement type maps to the credential record a worker must hold.
export const REQUIREMENT_TYPES = {
  business_license: { label: 'Automotive business license', credential: 'business', status: 'license_required' },
  facility_registration: { label: 'Repair facility registration', credential: 'business', status: 'registration_required' },
  individual_license: { label: 'Individual mechanic license', credential: 'license', status: 'license_required' },
  certification: { label: 'Specialty certification', credential: 'certification', status: 'certification_required' },
  local_permit: { label: 'Local city or county permit', credential: 'license', status: 'local_permit_required' },
  insurance: { label: 'Insurance required by law', credential: 'insurance', status: 'insurance_required' },
  mobile_requirement: { label: 'Mobile mechanic requirement', credential: 'license', status: 'additional_verification_required' },
  other: { label: 'Additional requirement', credential: 'license', status: 'additional_verification_required' },
};

export const SERVICE_STATUS = {
  eligible: { label: 'Eligible', tone: 'green', note: 'Every verified requirement is on file.' },
  no_requirement_identified: {
    label: 'No specific license identified',
    tone: 'gray',
    note: 'No verified requirement is on file. Flagged for legal review, not approved.',
  },
  license_required: { label: 'License required', tone: 'orange', note: 'A license must be approved before this service can be booked.' },
  registration_required: { label: 'Registration required', tone: 'orange', note: 'A facility registration must be approved before this service can be booked.' },
  certification_required: { label: 'Certification required', tone: 'orange', note: 'A certification must be approved before this service can be booked.' },
  local_permit_required: { label: 'Local permit required', tone: 'yellow', note: 'A city or county permit must be approved before this service can be booked.' },
  insurance_required: { label: 'Insurance required by law', tone: 'yellow', note: 'Proof of insurance must be approved before this service can be booked.' },
  additional_verification_required: {
    label: 'Additional verification required',
    tone: 'purple',
    note: 'A requirement for this location is still pending legal review.',
  },
};

const todayISO = () => new Date().toISOString().slice(0, 10);
const norm = (v) => String(v || '').trim().toLowerCase();
const isExpired = (cred) => Boolean(cred.expiration_date) && String(cred.expiration_date) < todayISO();

function scopeMatches(rule, region) {
  if (String(rule.country || 'US').toUpperCase() !== String(region.country || 'US').toUpperCase()) return false;
  // A rule with no state is a federal rule that applies everywhere.
  if (rule.state_abbr && String(rule.state_abbr).toUpperCase() !== String(region.state_abbr || '').toUpperCase()) return false;
  if (rule.county && norm(rule.county) !== norm(region.county)) return false;
  if (rule.city && norm(rule.city) !== norm(region.city)) return false;
  return true;
}

function modeMatches(rule, region) {
  const modes = Array.isArray(rule.applies_to_modes) ? rule.applies_to_modes : [];
  if (!modes.length || modes.includes('all') || modes.includes('both')) return true;
  return modes.includes(region.service_mode || 'both');
}

function serviceMatches(rule, service) {
  return !rule.service || rule.service === 'all' || rule.service === service;
}

function matchCredential(rule, region, service, credentials) {
  const type = (REQUIREMENT_TYPES[rule.requirement_type] || REQUIREMENT_TYPES.other).credential;
  const candidates = credentials.filter((c) => c.status === 'approved' && c.credential_type === type);
  const inScope = candidates.filter((c) => {
    if (c.state && rule.state_abbr && String(c.state).toUpperCase() !== String(rule.state_abbr).toUpperCase()) return false;
    if (c.service && c.service !== 'all' && rule.service !== 'all' && c.service !== service) return false;
    return true;
  });
  const valid = inScope.find((c) => !isExpired(c));
  if (valid) return { state: 'met', credential: valid };
  const expired = inScope.find(isExpired);
  if (expired) return { state: 'expired', credential: expired };
  return { state: 'missing' };
}

export function evaluateService({ region, service, rules, credentials }) {
  const base = {
    service,
    service_label: serviceLabel(service),
    region_id: region.id,
    requirements: [],
  };
  const matched = rules.filter(
    (r) => r.active !== false && scopeMatches(r, region) && modeMatches(r, region) && serviceMatches(r, service),
  );

  if (!matched.length) {
    return {
      ...base,
      status: 'no_requirement_identified',
      eligible: false,
      reason: `No verified licensing requirement is on file for ${serviceLabel(service)} in ${region.city || region.state_name || region.state_abbr}. GIG flags this for review instead of assuming no license is needed.`,
    };
  }

  const requirements = matched.map((rule) => {
    const match = matchCredential(rule, region, service, credentials);
    return {
      rule_id: rule.id,
      requirement_type: rule.requirement_type,
      requirement_label: (REQUIREMENT_TYPES[rule.requirement_type] || REQUIREMENT_TYPES.other).label,
      credential_name: rule.credential_name,
      reason: rule.requirement_reason || '',
      agency: rule.issuing_agency || '',
      application_url: rule.application_url || '',
      verification_url: rule.verification_url || '',
      documents: rule.required_documents || '',
      expiration_required: Boolean(rule.expiration_required),
      effective_date: rule.effective_date || '',
      last_verified_date: rule.last_verified_date || '',
      official_source: rule.official_source || '',
      pending_changes: rule.pending_changes || '',
      rule_status: rule.verification_status || 'unverified',
      state: match.state,
      credential_id: match.credential?.id || '',
      credential_expiration: match.credential?.expiration_date || '',
    };
  });

  const pending = matched.filter((r) => r.verification_status !== 'verified');
  if (pending.length) {
    return {
      ...base,
      requirements,
      status: 'additional_verification_required',
      eligible: false,
      reason: `${pending.length} requirement${pending.length === 1 ? '' : 's'} for ${serviceLabel(service)} in ${region.city || region.state_name || region.state_abbr} ${pending.length === 1 ? 'is' : 'are'} still pending legal verification. This service stays blocked until a GIG administrator verifies the rule.`,
    };
  }

  const unmet = requirements.filter((r) => r.state !== 'met');
  if (!unmet.length) {
    return {
      ...base,
      requirements,
      status: 'eligible',
      eligible: true,
      reason: `All verified requirements for ${serviceLabel(service)} are approved and current.`,
    };
  }

  const first = unmet[0];
  const status = (REQUIREMENT_TYPES[first.requirement_type] || REQUIREMENT_TYPES.other).status;
  const missingLabels = unmet.map((r) => r.credential_name).join(', ');
  return {
    ...base,
    requirements,
    status,
    eligible: false,
    reason: `${serviceLabel(service)} in ${region.city || region.state_name || region.state_abbr} requires ${missingLabels}. Upload and get approval before this service becomes bookable.`,
  };
}

export async function loadAutoContext(base44, workerId) {
  const [regionRows, credRows, ruleRows] = await Promise.all([
    base44.asServiceRole.entities.OperatingRegion.filter({ worker_id: workerId }, { sort: 'created_date' }),
    base44.asServiceRole.entities.WorkerCredential.filter({ worker_id: workerId }),
    base44.asServiceRole.entities.AutoServiceRule.filter({ active: true }),
  ]);
  return { regions: arr(regionRows), credentials: arr(credRows), rules: arr(ruleRows) };
}

export function evaluateRegion(region, rules, credentials) {
  const services = (region.services || []).map((service) => evaluateService({ region, service, rules, credentials }));
  const eligible = services.filter((s) => s.eligible).length;
  return {
    ...region,
    services,
    eligible_service_count: eligible,
    blocked_service_count: services.length - eligible,
    evaluation_summary: services.length
      ? `${eligible} of ${services.length} services cleared in ${region.city || region.state_name || region.state_abbr}`
      : 'No services selected for this region',
  };
}

export async function evaluateWorkerAutomotive(base44, workerId) {
  const { regions, credentials, rules } = await loadAutoContext(base44, workerId);
  const evaluated = regions.map((region) => evaluateRegion(region, rules, credentials));
  return {
    regions: evaluated,
    credentials,
    rule_count: rules.length,
    eligible_total: evaluated.reduce((sum, r) => sum + r.eligible_service_count, 0),
    service_total: evaluated.reduce((sum, r) => sum + (r.services || []).length, 0),
  };
}

// Enforcement used before a worker may claim, apply for or be booked on an automotive job.
export async function autoJobGate(base44, job, worker) {
  if (String(job.trade || '') !== AUTO_TRADE) return { ok: true };
  const service = job.auto_service || '';
  if (!service) {
    return {
      ok: false,
      error: 'This automotive job does not name the service being performed, so GIG cannot verify licensing for it.',
    };
  }
  const { regions, credentials, rules } = await loadAutoContext(base44, worker.id);
  const inState = regions.filter(
    (r) => String(r.state_abbr || '').toUpperCase() === String(job.state || '').toUpperCase(),
  );
  if (!inState.length) {
    return {
      ok: false,
      error: `This job is in ${job.state_name || job.state || 'a state'} which is not one of your operating regions. Add that region before taking work there.`,
    };
  }
  // Match the job to the worker's own region by city, county or ZIP; a region entered with
  // only a state (no city/county/ZIP) is treated as covering that whole state.
  const zip5 = (v) => String(v || '').replace(/[^0-9]/g, '').slice(0, 5);
  const matchesJob = (r) =>
    (r.city && job.city && norm(r.city) === norm(job.city)) ||
    (r.county && job.county && norm(r.county) === norm(job.county)) ||
    (r.zip && job.zip && zip5(r.zip) === zip5(job.zip));
  const broad = inState.find((r) => !r.city && !r.county && !r.zip);
  const region = inState.find(matchesJob) || broad || (!(job.city || job.county || job.zip) ? inState[0] : null);
  if (!region) {
    return {
      ok: false,
      error: `This job in ${job.city || job.county || job.state} is outside your operating regions in ${job.state_name || job.state}. Add that city or county as an operating region before taking work there.`,
    };
  }

  if (Array.isArray(region.services) && region.services.length && !region.services.includes(service)) {
    return {
      ok: false,
      error: `You have not added ${serviceLabel(service)} to your operating region for ${region.city || region.state_name || region.state_abbr}. Add the service and provide its requirements first.`,
    };
  }

  const evaluation = evaluateService({ region, service, rules, credentials });
  if (evaluation.eligible) return { ok: true, region, evaluation };
  return { ok: false, error: evaluation.reason, evaluation, region };
}

export function automotiveSnapshot(evaluation) {
  if (!evaluation) return '';
  const reqs = (evaluation.requirements || [])
    .map((r) => `${r.credential_name} (${r.state})`)
    .join(', ');
  return `${serviceLabel(evaluation.service)}: ${(SERVICE_STATUS[evaluation.status] || {}).label || evaluation.status}${reqs ? ` | ${reqs}` : ''}`.slice(0, 500);
}