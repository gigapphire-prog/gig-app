// Shared nationwide compliance helpers for GIG marketplace functions.
import { autoJobGate, automotiveSnapshot } from './automotive.ts';
import { serviceClassFor } from './pricing.ts';

export const US_STATES = [
  { abbr: 'AL', name: 'Alabama' },
  { abbr: 'AK', name: 'Alaska' },
  { abbr: 'AZ', name: 'Arizona' },
  { abbr: 'AR', name: 'Arkansas' },
  { abbr: 'CA', name: 'California' },
  { abbr: 'CO', name: 'Colorado' },
  { abbr: 'CT', name: 'Connecticut' },
  { abbr: 'DE', name: 'Delaware' },
  { abbr: 'DC', name: 'District of Columbia' },
  { abbr: 'FL', name: 'Florida' },
  { abbr: 'GA', name: 'Georgia' },
  { abbr: 'HI', name: 'Hawaii' },
  { abbr: 'ID', name: 'Idaho' },
  { abbr: 'IL', name: 'Illinois' },
  { abbr: 'IN', name: 'Indiana' },
  { abbr: 'IA', name: 'Iowa' },
  { abbr: 'KS', name: 'Kansas' },
  { abbr: 'KY', name: 'Kentucky' },
  { abbr: 'LA', name: 'Louisiana' },
  { abbr: 'ME', name: 'Maine' },
  { abbr: 'MD', name: 'Maryland' },
  { abbr: 'MA', name: 'Massachusetts' },
  { abbr: 'MI', name: 'Michigan' },
  { abbr: 'MN', name: 'Minnesota' },
  { abbr: 'MS', name: 'Mississippi' },
  { abbr: 'MO', name: 'Missouri' },
  { abbr: 'MT', name: 'Montana' },
  { abbr: 'NE', name: 'Nebraska' },
  { abbr: 'NV', name: 'Nevada' },
  { abbr: 'NH', name: 'New Hampshire' },
  { abbr: 'NJ', name: 'New Jersey' },
  { abbr: 'NM', name: 'New Mexico' },
  { abbr: 'NY', name: 'New York' },
  { abbr: 'NC', name: 'North Carolina' },
  { abbr: 'ND', name: 'North Dakota' },
  { abbr: 'OH', name: 'Ohio' },
  { abbr: 'OK', name: 'Oklahoma' },
  { abbr: 'OR', name: 'Oregon' },
  { abbr: 'PA', name: 'Pennsylvania' },
  { abbr: 'RI', name: 'Rhode Island' },
  { abbr: 'SC', name: 'South Carolina' },
  { abbr: 'SD', name: 'South Dakota' },
  { abbr: 'TN', name: 'Tennessee' },
  { abbr: 'TX', name: 'Texas' },
  { abbr: 'UT', name: 'Utah' },
  { abbr: 'VT', name: 'Vermont' },
  { abbr: 'VA', name: 'Virginia' },
  { abbr: 'WA', name: 'Washington' },
  { abbr: 'WV', name: 'West Virginia' },
  { abbr: 'WI', name: 'Wisconsin' },
  { abbr: 'WY', name: 'Wyoming' },
];

export const STATE_STATUS_LABELS = {
  pending_legal_review: 'Pending Legal Review',
  pending_approval: 'Pending Approval',
  approved: 'Approved',
  restricted: 'Restricted',
  disabled: 'Disabled',
};

export const VERIFICATION_LABELS = {
  unverified: 'Unverified',
  pending_legal_review: 'Pending Legal Review',
  verified: 'Verified',
  approved: 'Approved',
};

export const POLICY_LABELS = {
  not_reviewed: 'Not reviewed',
  permitted: 'Permitted',
  restricted: 'Restricted',
  prohibited: 'Not permitted',
  required: 'Required',
  documented: 'Documented',
};

export function statusLabel(status) {
  return STATE_STATUS_LABELS[status] || 'Pending Legal Review';
}

export function verificationLabel(status) {
  return VERIFICATION_LABELS[status] || 'Unverified';
}

export function policyLabel(status) {
  return POLICY_LABELS[status] || 'Not reviewed';
}

// Every state profile must document each of these before it can be approved.
export const REQUIREMENT_FIELDS = [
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

export function missingRequirements(profile) {
  if (!profile) return REQUIREMENT_FIELDS.map((f) => f.label);
  return REQUIREMENT_FIELDS.filter((f) => !String(profile[f.key] || '').trim()).map((f) => f.label);
}

export function isVerified(profile) {
  return ['verified', 'approved'].includes(profile?.verification_status);
}

export function normalizeState(input) {
  if (!input) return null;
  const raw = String(input).trim();
  if (!raw) return null;
  const upper = raw.toUpperCase();
  const byAbbr = US_STATES.find((s) => s.abbr === upper);
  if (byAbbr) return byAbbr;
  const lower = raw.toLowerCase();
  return US_STATES.find((s) => s.name.toLowerCase() === lower) || null;
}

function firstRow(rows) {
  return Array.isArray(rows) ? rows[0] : (rows?.items || [])[0];
}

export async function getStateProfile(base44, stateInput) {
  const state = normalizeState(stateInput);
  if (!state) return { state: null, profile: null };
  const rows = await base44.asServiceRole.entities.StateCompliance.filter({ state_abbr: state.abbr });
  return { state, profile: firstRow(rows) || null };
}

export async function getTradeRule(base44, abbr, trade) {
  if (!abbr || !trade) return null;
  const rows = await base44.asServiceRole.entities.StateTradeRule.filter({ state_abbr: abbr, trade });
  return firstRow(rows) || null;
}

// Customer-facing policies that apply to a location and trade.
// `enforceable` is false whenever the recorded law forbids the term, so GIG
// never applies a deposit, cancellation fee or waiver that conflicts with it.
export function resolvePolicies(profile, rule) {
  const p = profile || {};
  const r = rule || {};
  const documented = (text) => (String(text || '').trim() ? 'documented' : 'not_reviewed');
  const item = (key, label, status, detail) => ({
    key,
    label,
    status: status || 'not_reviewed',
    detail: String(detail || '').trim(),
    enforceable: status !== 'prohibited',
  });

  return {
    deposits: item('deposits', 'Deposits', p.deposit_policy, r.deposit_restrictions || p.deposit_payment_restrictions),
    cancellation: item('cancellation', 'Cancellation fees', p.cancellation_fee_policy, r.cancellation_refund_requirements || p.cancellation_refund_requirements),
    refunds: item('refunds', 'Refunds', p.refund_policy, r.cancellation_refund_requirements || p.cancellation_refund_requirements),
    disputes: item('disputes', 'Disputes & consumer rights', documented(p.consumer_protection_requirements), p.consumer_protection_requirements),
    waiver: item('waiver', 'Waivers & liability disclosures', p.waiver_policy, r.waiver_requirements || p.waiver_contract_requirements),
    esignature: item('esignature', 'Electronic signatures', p.esignature_policy, p.waiver_contract_requirements),
    privacy: item('privacy', 'Privacy & data protection', documented(r.privacy_requirements || p.privacy_requirements), r.privacy_requirements || p.privacy_requirements),
    subscription: item('subscription', 'Subscription & auto-renewal', documented(p.subscription_cancellation_requirements), p.subscription_cancellation_requirements),
  };
}

export function requiredCredentialTypes(rule, licenseForAllTrades = false) {
  const explicit = Array.isArray(rule?.required_credential_types) ? rule.required_credential_types.filter(Boolean) : [];
  const implied = [
    rule?.license_required && 'license',
    rule?.certification_required && 'certification',
    rule?.insurance_required && 'insurance',
    rule?.business_registration_required && 'business',
  ].filter(Boolean);
  const types = new Set([...explicit, ...implied]);
  if (licenseForAllTrades) types.add('license');
  return Array.from(types);
}

// Platform policy: every trade in every state needs a license credential.
let licensePolicyCache = { at: 0, value: false };
export async function licenseRequiredForAllTrades(base44) {
  const now = Date.now();
  if (now - licensePolicyCache.at < 60000) return licensePolicyCache.value;
  let value = false;
  try {
    const rows = await base44.asServiceRole.entities.PlatformSettings.list();
    const settings = Array.isArray(rows) ? rows[0] : (rows?.items || [])[0];
    value = Boolean(settings?.require_license_all_trades);
  } catch (e) {
    value = false;
  }
  licensePolicyCache = { at: now, value };
  return value;
}

function credentialLabel(type, rule, trade) {
  if (type === 'license') return rule?.license_name || `${trade} contractor license`;
  if (type === 'certification') return rule?.certification_name || `${trade} certification`;
  if (type === 'insurance') return 'certificate of insurance';
  if (type === 'business') return 'business registration document';
  if (type === 'identity') return 'government-issued ID';
  return type;
}

// Resolves whether a booking may be created for a location + trade.
export async function evaluateCompliance(base44, { state, trade, city }) {
  const resolved = normalizeState(state);
  const base = {
    allowed: false,
    state_abbr: resolved?.abbr || '',
    state_name: resolved?.name || '',
    city: city || '',
    trade: trade || '',
    status: 'unknown',
    reason: '',
    rule: null,
    policies: null,
    requirements: { license: false, certification: false, insurance: false, credential_types: [] },
  };

  if (!resolved) {
    return { ...base, reason: 'Choose a service state so GIG can apply the correct compliance rules.' };
  }

  const { profile } = await getStateProfile(base44, resolved.abbr);
  const policies = profile ? resolvePolicies(profile, null) : null;

  if (!trade) {
    return { ...base, status: profile?.operational_status || 'unverified', reason: 'Choose a trade category to check compliance.', profile, policies };
  }

  // General labor is unregulated, so it is open in every state.
  const serviceClass = await serviceClassFor(base44, trade);
  const regulated = serviceClass === 'licensed' || serviceClass === 'restricted';

  // General labor is unregulated, so it is open nationwide, but a state GIG has
  // shut down or restricted still governs what may happen inside it.
  if (!regulated) {
    if (profile?.operational_status === 'disabled') {
      return {
        ...base,
        status: 'disabled',
        profile,
        policies,
        reason: `${resolved.name} is Disabled for GIG bookings.`,
      };
    }
    const openTrades = profile?.approved_trade_categories || [];
    if (profile?.operational_status === 'restricted' && !openTrades.includes(trade)) {
      return {
        ...base,
        status: 'restricted',
        profile,
        policies,
        reason: `${resolved.name} is Restricted and ${trade} is not on its approved trade list.`,
      };
    }
    return {
      ...base,
      allowed: true,
      status: profile?.operational_status || 'general_labor',
      profile,
      policies,
      reason: `General labor is open nationwide in ${resolved.name}.`,
    };
  }

  // No recorded requirements means nothing has been verified for this state yet,
  // so regulated work stays closed rather than falling back to the worker's credential.
  if (!profile) {
    return {
      ...base,
      status: 'no_state_profile',
      policies: null,
      reason: `${resolved.name} has no recorded compliance requirements yet, so ${trade} bookings are closed there until GIG verifies them.`,
    };
  }

  if (profile.operational_status === 'disabled') {
    return {
      ...base,
      status: 'disabled',
      profile,
      policies,
      reason: `${resolved.name} is Disabled for GIG bookings.`,
    };
  }

  const approvedTrades = profile.approved_trade_categories || [];

  // A state may only authorise regulated work once its requirements are recorded,
  // verified and approved. Pending states stay closed for licensed trades.
  if (['pending_legal_review', 'pending_approval'].includes(profile.operational_status)) {
    return {
      ...base,
      status: profile.operational_status,
      profile,
      policies,
      reason: `${resolved.name} is still under GIG legal review, so ${trade} bookings are closed there until its requirements are verified and approved.`,
    };
  }

  if (!isVerified(profile)) {
    return {
      ...base,
      status: 'unverified',
      profile,
      policies,
      reason: `${resolved.name} has not had its requirements verified, so ${trade} bookings are closed there.`,
    };
  }

  if (profile.operational_status === 'restricted' && !approvedTrades.includes(trade)) {
    return {
      ...base,
      status: 'restricted',
      profile,
      policies,
      reason: `${resolved.name} is Restricted and ${trade} is not on its approved trade list.`,
    };
  }

  if (!approvedTrades.includes(trade)) {
    return {
      ...base,
      status: profile.operational_status,
      profile,
      policies,
      reason: `${trade} is not an approved trade for ${resolved.name}.`,
    };
  }

  const rule = await getTradeRule(base44, resolved.abbr, trade);
  // A trade rule that has not been approved keeps that trade closed in this state.
  if (rule && rule.approval_status !== 'approved') {
    return {
      ...base,
      status: rule.approval_status,
      rule,
      profile,
      policies: resolvePolicies(profile, rule),
      reason: `${trade} is ${statusLabel(rule.approval_status)} in ${resolved.name}. Bookings for this trade are paused.`,
    };
  }

  const licenseForAll = await licenseRequiredForAllTrades(base44);
  return {
    ...base,
    allowed: true,
    status: profile.operational_status,
    rule,
    profile,
    policies: resolvePolicies(profile, rule),
    reason: `Cleared for ${trade} in ${resolved.name}.`,
    requirements: {
      license: Boolean(rule?.license_required) || licenseForAll,
      certification: Boolean(rule?.certification_required),
      insurance: Boolean(rule?.insurance_required),
      business_registration: Boolean(rule?.business_registration_required),
      credential_types: requiredCredentialTypes(rule, licenseForAll),
      license_name: rule?.license_name || (licenseForAll ? `${trade} contractor license` : ''),
      certification_name: rule?.certification_name || '',
      insurance_minimum: rule?.insurance_minimum || '',
      local_requirements: rule?.local_requirements || '',
      local_jurisdictions: rule?.local_jurisdictions || '',
    },
  };
}

export function workerCoversState(worker, abbr) {
  if (!worker || !abbr) return true;
  const states = (worker.service_states || []).map((s) => String(s).toUpperCase());
  if (states.length) return states.includes(abbr);
  if (worker.state) return String(worker.state).toUpperCase() === abbr;
  return true;
}

const credentialMatchesState = (cred, abbr) => {
  if (!cred.state) return true;
  return String(cred.state).toUpperCase() === String(abbr).toUpperCase();
};

const todayISO = () => new Date().toISOString().slice(0, 10);

const isExpired = (cred) => Boolean(cred.expiration_date) && String(cred.expiration_date) < todayISO();

// Checks the worker holds every approved, unexpired credential the rule requires.
export async function workerCredentialCheck(base44, workerId, trade, stateAbbr, rule) {
  const types = requiredCredentialTypes(rule, await licenseRequiredForAllTrades(base44));
  if (!types.length) return { ok: true, missing: [], expired: [] };

  const rows = await base44.asServiceRole.entities.WorkerCredential.filter({ worker_id: workerId, trade });
  const all = Array.isArray(rows) ? rows : (rows?.items || []);
  const approved = all.filter((c) => c.status === 'approved');
  const valid = approved.filter((c) => !isExpired(c));
  const missing = [];
  const expired = [];

  types.forEach((type) => {
    const inState = (c) => c.credential_type === type && credentialMatchesState(c, stateAbbr);
    if (valid.some(inState)) return;
    const label = credentialLabel(type, rule, trade);
    if (approved.some((c) => inState(c) && isExpired(c))) {
      expired.push(label);
      missing.push(`${label} (expired — renewal required)`);
    } else {
      missing.push(label);
    }
  });

  return { ok: missing.length === 0, missing, expired };
}

// Full gate used before any booking, application or claim.
export async function gateJobForWorker(base44, job, worker) {
  const compliance = await evaluateCompliance(base44, { state: job.state, trade: job.trade, city: job.city });
  if (!compliance.allowed) {
    return { ok: false, error: compliance.reason, compliance };
  }
  if (job.permit_required && job.permit_status !== 'verified') {
    return {
      ok: false,
      error: `This job needs a ${job.permit_authority || 'local'} permit confirmed before any worker can take it. GIG has not verified the permit yet.`,
      compliance,
    };
  }
  if (!workerCoversState(worker, compliance.state_abbr)) {
    return {
      ok: false,
      error: `This job is in ${compliance.state_name}, which is outside your operating locations. Update your service states to take work there.`,
      compliance,
    };
  }
  const credentials = await workerCredentialCheck(base44, worker.id, job.trade, compliance.state_abbr, compliance.rule);
  if (!credentials.ok) {
    return {
      ok: false,
      error: `${compliance.state_name} requires an approved ${credentials.missing.join(', ')} before you can take ${job.trade} work.`,
      compliance,
    };
  }
  const automotive = await autoJobGate(base44, job, worker);
  if (!automotive.ok) {
    return {
      ok: false,
      error: automotive.error,
      compliance: { ...compliance, automotive: automotive.evaluation || null },
    };
  }
  if (automotive.evaluation) {
    return {
      ok: true,
      compliance: {
        ...compliance,
        automotive: automotive.evaluation,
        snapshot_extra: automotiveSnapshot(automotive.evaluation),
      },
    };
  }
  return { ok: true, compliance };
}

export function complianceSnapshot(compliance) {
  const p = compliance.policies || {};
  const parts = [
    `${compliance.state_name || compliance.state_abbr}`,
    `status: ${statusLabel(compliance.status)}`,
    `verification: ${verificationLabel(compliance.profile?.verification_status)}`,
    compliance.trade ? `trade: ${compliance.trade}` : '',
    compliance.rule?.license_required ? `license: ${compliance.rule.license_name || 'required'}` : 'license: not required',
    compliance.rule?.insurance_required ? `insurance: ${compliance.rule.insurance_minimum || 'required'}` : 'insurance: not required',
    p.deposits ? `deposits: ${policyLabel(p.deposits.status)}` : '',
    p.cancellation ? `cancellation: ${policyLabel(p.cancellation.status)}` : '',
    p.waiver ? `waiver: ${policyLabel(p.waiver.status)}` : '',
    compliance.rule?.local_requirements ? `local: ${compliance.rule.local_requirements}` : '',
    compliance.snapshot_extra || '',
  ];
  return parts.filter(Boolean).join(' | ').slice(0, 900);
}

// Cancellation terms for a booked job. A fee is only ever applied when the
// recorded state law permits it; otherwise the cancellation is free.
export async function cancellationTerms(base44, job, settings) {
  const resolved = await getStateProfile(base44, job?.state || job?.state_name);
  const profile = resolved.profile;
  const rule = profile ? await getTradeRule(base44, profile.state_abbr, job?.trade) : null;
  const policies = resolvePolicies(profile, rule);
  const windowHours = Number(settings?.cancellation_window_hours ?? 24);
  const feePercent = Number(settings?.cancellation_fee_percent ?? 20);
  const startMs = job?.scheduled_start ? new Date(job.scheduled_start).getTime() : null;
  const hoursUntil = startMs ? Math.round(((startMs - Date.now()) / 3600000) * 10) / 10 : null;
  const insideWindow = hoursUntil === null ? true : hoursUntil < windowHours;
  const feePermitted = Boolean(policies.cancellation && policies.cancellation.status === 'permitted' && policies.cancellation.enforceable);
  const reason = !feePermitted
    ? `No cancellation fee applied: ${profile?.state_abbr || 'this location'} has not approved a cancellation fee (${policyLabel(policies.cancellation?.status)}).`
    : insideWindow
      ? `Cancelled ${hoursUntil}h before the scheduled start, inside the ${windowHours}h window.`
      : `Cancelled ${hoursUntil}h before the scheduled start, outside the ${windowHours}h window.`;
  return { profile, rule, policies, windowHours, feePercent, hoursUntil, insideWindow, feePermitted, reason };
}