import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { US_STATES, evaluateCompliance, getStateProfile, normalizeState } from '../../shared/compliance.ts';
import { audit } from '../../shared/gig.ts';

const STATE_FIELDS = [
  'operational_status', 'approved_trade_categories', 'state_local_licensing', 'required_contractor_licenses',
  'required_certifications', 'trade_specific_regulations', 'worker_classification_requirements',
  'independent_contractor_requirements', 'business_registration_requirements', 'sales_tax_service_rules',
  'insurance_requirements', 'consumer_protection_requirements', 'deposit_payment_restrictions',
  'cancellation_refund_requirements', 'waiver_contract_requirements', 'privacy_requirements',
  'subscription_cancellation_requirements', 'federal_regulations', 'local_business_requirements',
  'licensing_authority', 'deposit_policy', 'cancellation_fee_policy', 'refund_policy', 'waiver_policy',
  'esignature_policy', 'last_compliance_review_date', 'legal_source', 'effective_date', 'next_review_date',
  'verification_status', 'verified_by', 'verified_date', 'regulatory_watch', 'admin_notes', 'status_reason',
];

const RULE_FIELDS = [
  'approval_status', 'license_required', 'license_name', 'certification_required', 'certification_name',
  'insurance_required', 'insurance_minimum', 'business_registration_required', 'required_credential_types',
  'worker_classification_requirements', 'deposit_restrictions', 'cancellation_refund_requirements',
  'waiver_requirements', 'privacy_requirements', 'sales_tax_treatment', 'local_jurisdictions',
  'local_requirements', 'notes', 'legal_source', 'effective_date', 'next_review_date',
  'verification_status', 'verified_by', 'verified_date', 'last_reviewed_date',
];

const VERIFIED = ['verified', 'approved'];
const today = () => new Date().toISOString().slice(0, 10);

function pick(source, fields) {
  const out = {};
  fields.forEach((f) => {
    if (source[f] !== undefined) out[f] = source[f];
  });
  return out;
}

// Records who verified the requirements and when, and never lets an
// unverified profile be marked approved.
function stampVerification(patch, user) {
  if (patch.verification_status && VERIFIED.includes(patch.verification_status)) {
    patch.verified_by = user.email || user.full_name || 'administrator';
    patch.verified_date = today();
  }
  return patch;
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const action = body.action;

    // Authenticated read: can this location + trade be booked, and which policies apply?
    if (action === 'check') {
      const compliance = await evaluateCompliance(base44, { state: body.state, trade: body.trade, city: body.city });
      return Response.json({ compliance });
    }

    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    if (action === 'seed_states') {
      const existing = await base44.asServiceRole.entities.StateCompliance.list('-created_date', 200);
      const rows = Array.isArray(existing) ? existing : (existing?.items || []);
      const have = new Set(rows.map((r) => String(r.state_abbr || '').toUpperCase()));
      const missing = US_STATES.filter((s) => !have.has(s.abbr));
      if (!missing.length) return Response.json({ ok: true, created: 0, total: rows.length });
      const created = await base44.asServiceRole.entities.StateCompliance.bulkCreate(missing.map((s) => ({
        state_name: s.name,
        state_abbr: s.abbr,
        operational_status: 'pending_legal_review',
        verification_status: 'unverified',
        approved_trade_categories: [],
        admin_notes: 'Seeded for nationwide expansion. Requirements have not been verified — complete legal review before approval.',
        sort_order: US_STATES.findIndex((x) => x.abbr === s.abbr),
      })));
      await audit(base44, user, 'seed_state_compliance', 'StateCompliance', '', `created=${missing.length}`);
      return Response.json({ ok: true, created: Array.isArray(created) ? created.length : missing.length, total: rows.length + missing.length });
    }

    if (action === 'update_state') {
      const resolved = normalizeState(body.state_abbr);
      if (!resolved) return Response.json({ error: 'Unknown state' }, { status: 400 });
      const { profile } = await getStateProfile(base44, resolved.abbr);
      if (!profile) return Response.json({ error: 'State profile not found' }, { status: 404 });
      const patch = stampVerification(pick(body.patch || {}, STATE_FIELDS), user);
      const merged = { ...profile, ...patch };
      if (merged.operational_status === 'approved' && !VERIFIED.includes(merged.verification_status)) {
        return Response.json({ error: `${resolved.name} cannot be approved until its requirements are marked Verified.` }, { status: 400 });
      }
      if (patch.operational_status === 'approved' && !merged.last_compliance_review_date) {
        patch.last_compliance_review_date = today();
      }
      const updated = await base44.asServiceRole.entities.StateCompliance.update(profile.id, patch);
      await audit(base44, user, 'update_state_compliance', 'StateCompliance', profile.id, `${resolved.abbr}: ${JSON.stringify(patch).slice(0, 400)}`);
      return Response.json({ ok: true, state: updated });
    }

    if (action === 'set_status') {
      const resolved = normalizeState(body.state_abbr);
      const status = body.status;
      const valid = ['pending_legal_review', 'pending_approval', 'approved', 'restricted', 'disabled'];
      if (!resolved || !valid.includes(status)) return Response.json({ error: 'state_abbr and a valid status are required' }, { status: 400 });
      const { profile } = await getStateProfile(base44, resolved.abbr);
      if (!profile) return Response.json({ error: 'State profile not found' }, { status: 404 });
      if (status === 'approved' && !VERIFIED.includes(profile.verification_status)) {
        return Response.json({ error: `${resolved.name} cannot be approved until its requirements are marked Verified.` }, { status: 400 });
      }
      const patch = { operational_status: status, status_reason: body.status_reason || '' };
      if (status === 'approved' && !profile.last_compliance_review_date) {
        patch.last_compliance_review_date = today();
      }
      const updated = await base44.asServiceRole.entities.StateCompliance.update(profile.id, patch);
      await audit(base44, user, 'set_state_status', 'StateCompliance', profile.id, `${resolved.abbr} -> ${status}; ${body.status_reason || ''}`);
      return Response.json({ ok: true, state: updated });
    }

    if (action === 'upsert_trade_rule') {
      const resolved = normalizeState(body.state_abbr);
      const trade = body.trade;
      if (!resolved || !trade) return Response.json({ error: 'state_abbr and trade are required' }, { status: 400 });
      const patch = stampVerification(pick(body.patch || {}, RULE_FIELDS), user);
      const existing = await base44.asServiceRole.entities.StateTradeRule.filter({ state_abbr: resolved.abbr, trade });
      const row = (Array.isArray(existing) ? existing : (existing?.items || []))[0];
      const merged = { ...(row || {}), ...patch };
      if (merged.approval_status === 'approved' && !VERIFIED.includes(merged.verification_status)) {
        return Response.json({ error: `${trade} in ${resolved.name} cannot be approved until its requirements are marked Verified.` }, { status: 400 });
      }
      const payload = { state_abbr: resolved.abbr, state_name: resolved.name, trade, ...patch };
      const saved = row
        ? await base44.asServiceRole.entities.StateTradeRule.update(row.id, payload)
        : await base44.asServiceRole.entities.StateTradeRule.create(payload);
      await audit(base44, user, 'save_state_trade_rule', 'StateTradeRule', saved.id, `${resolved.abbr}/${trade}: ${JSON.stringify(patch).slice(0, 300)}`);
      return Response.json({ ok: true, rule: saved });
    }

    // Temporarily pull a service offline in one state without losing its record.
    if (action === 'set_trade_status') {
      const resolved = normalizeState(body.state_abbr);
      const trade = body.trade;
      const status = body.status;
      const valid = ['pending_review', 'pending_approval', 'approved', 'restricted', 'disabled'];
      if (!resolved || !trade || !valid.includes(status)) {
        return Response.json({ error: 'state_abbr, trade and a valid status are required' }, { status: 400 });
      }
      const existing = await base44.asServiceRole.entities.StateTradeRule.filter({ state_abbr: resolved.abbr, trade });
      const row = (Array.isArray(existing) ? existing : (existing?.items || []))[0];
      if (!row) return Response.json({ error: 'Trade rule not found for that state' }, { status: 404 });
      if (status === 'approved' && !VERIFIED.includes(row.verification_status)) {
        return Response.json({ error: `${trade} in ${resolved.name} cannot be approved until its requirements are marked Verified.` }, { status: 400 });
      }
      const updated = await base44.asServiceRole.entities.StateTradeRule.update(row.id, { approval_status: status });
      await audit(base44, user, 'set_trade_status', 'StateTradeRule', row.id, `${resolved.abbr}/${trade} -> ${status}`);
      return Response.json({ ok: true, rule: updated });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}