// Shared nationwide compliance helpers for GIG marketplace functions.

export const US_STATES = [
  { abbr: 'AL', name: 'Alabama' },
  { abbr: 'AK', name: 'Alaska' },
  { abbr: 'AZ', name: 'Arizona' },
  { abbr: 'AR', name: 'Arkansas' },
  { abbr: 'CA', name: 'California' },
  { abbr: 'CO', name: 'Colorado' },
  { abbr: 'CT', name: 'Connecticut' },
  { abbr: 'DE', name: 'Delaware' },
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

export function statusLabel(status) {
  return STATE_STATUS_LABELS[status] || 'Pending Legal Review';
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
    requirements: { license: false, certification: false, insurance: false },
  };

  if (!resolved) {
    return { ...base, reason: 'Choose a service state so GIG can apply the correct compliance rules.' };
  }

  const { profile } = await getStateProfile(base44, resolved.abbr);
  if (!profile) {
    return {
      ...base,
      status: 'not_configured',
      reason: `${resolved.name} does not have a compliance profile yet. A GIG administrator must complete legal review before bookings open there.`,
    };
  }

  const status = profile.operational_status || 'pending_legal_review';
  if (status !== 'approved') {
    return {
      ...base,
      status,
      reason: `${resolved.name} is ${statusLabel(status)}. Bookings are paused there until a GIG administrator approves the state.`,
      profile,
    };
  }

  if (!trade) {
    return { ...base, status, reason: 'Choose a trade category to check compliance.', profile };
  }

  const approvedTrades = profile.approved_trade_categories || [];
  if (!approvedTrades.includes(trade)) {
    return {
      ...base,
      status,
      reason: `${trade} is not approved for GIG bookings in ${resolved.name}. Choose another trade or contact GIG support.`,
      profile,
    };
  }

  const rule = await getTradeRule(base44, resolved.abbr, trade);
  if (rule && rule.approval_status !== 'approved') {
    return {
      ...base,
      status: rule.approval_status,
      rule,
      profile,
      reason: `${trade} is ${statusLabel(rule.approval_status)} in ${resolved.name}. Bookings for this trade are paused.`,
    };
  }

  return {
    ...base,
    allowed: true,
    status: 'approved',
    rule,
    profile,
    reason: `Cleared for ${trade} in ${resolved.name}.`,
    requirements: {
      license: Boolean(rule?.license_required),
      certification: Boolean(rule?.certification_required),
      insurance: Boolean(rule?.insurance_required),
      license_name: rule?.license_name || '',
      certification_name: rule?.certification_name || '',
      insurance_minimum: rule?.insurance_minimum || '',
      local_requirements: rule?.local_requirements || '',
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

// Checks the worker holds every approved credential the state trade rule requires.
export async function workerCredentialCheck(base44, workerId, trade, stateAbbr, rule) {
  if (!rule) return { ok: true, missing: [] };
  const rows = await base44.asServiceRole.entities.WorkerCredential.filter({ worker_id: workerId, trade, status: 'approved' });
  const list = Array.isArray(rows) ? rows : (rows?.items || []);
  const missing = [];

  if (rule.license_required && !list.some((c) => c.credential_type === 'license' && credentialMatchesState(c, stateAbbr))) {
    missing.push(rule.license_name || `contractor license for ${trade}`);
  }
  if (rule.certification_required && !list.some((c) => c.credential_type === 'certification' && credentialMatchesState(c, stateAbbr))) {
    missing.push(rule.certification_name || `${trade} certification`);
  }
  if (rule.insurance_required && !list.some((c) => c.credential_type === 'insurance' && credentialMatchesState(c, stateAbbr))) {
    missing.push('certificate of insurance');
  }

  return { ok: missing.length === 0, missing };
}

// Full gate used before any booking, application or claim.
export async function gateJobForWorker(base44, job, worker) {
  const compliance = await evaluateCompliance(base44, { state: job.state || 'AZ', trade: job.trade, city: job.city });
  if (!compliance.allowed) {
    return { ok: false, error: compliance.reason, compliance };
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
  return { ok: true, compliance };
}

export function complianceSnapshot(compliance) {
  const parts = [
    `${compliance.state_name || compliance.state_abbr}`,
    `status: ${statusLabel(compliance.status)}`,
    compliance.trade ? `trade: ${compliance.trade}` : '',
    compliance.rule?.license_required ? `license: ${compliance.rule.license_name || 'required'}` : 'license: not required',
    compliance.rule?.insurance_required ? `insurance: ${compliance.rule.insurance_minimum || 'required'}` : 'insurance: not required',
    compliance.rule?.local_requirements ? `local: ${compliance.rule.local_requirements}` : '',
  ];
  return parts.filter(Boolean).join(' | ').slice(0, 900);
}