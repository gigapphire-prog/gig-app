import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { evaluateWorkerAutomotive, evaluateService, autoJobGate, serviceLabel, AUTO_TRADE } from '../../shared/automotive.ts';
import { notifyAdmins } from '../../shared/gig.ts';

const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));
const todayISO = () => new Date().toISOString().slice(0, 10);

async function stampRegions(base44, workerId, evaluation) {
  await Promise.all(
    (evaluation.regions || []).filter((r) => r.id).map((r) =>
      base44.asServiceRole.entities.OperatingRegion.update(r.id, {
        last_evaluated_at: new Date().toISOString(),
        evaluation_summary: r.evaluation_summary,
        eligible_service_count: r.eligible_service_count,
        blocked_service_count: r.blocked_service_count,
      }).catch(() => {}),
    ),
  );
}

async function recalcForState(base44, stateAbbr) {
  const regions = arr(
    stateAbbr
      ? await base44.asServiceRole.entities.OperatingRegion.filter({ state_abbr: stateAbbr })
      : await base44.asServiceRole.entities.OperatingRegion.list(),
  );
  const workerIds = [...new Set(regions.map((r) => r.worker_id).filter(Boolean))];
  for (const workerId of workerIds) {
    const evaluation = await evaluateWorkerAutomotive(base44, workerId);
    await stampRegions(base44, workerId, evaluation);
  }
  return workerIds.length;
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const action = body.action;
    if (!action) return Response.json({ error: 'action is required' }, { status: 400 });

    const isAdmin = user.role === 'admin';
    const profileRows = await base44.asServiceRole.entities.WorkerProfile.filter({ user_id: user.id });
    const profile = arr(profileRows)[0] || null;

    if (action === 'evaluate') {
      const workerId = body.worker_id && isAdmin ? body.worker_id : profile?.id;
      if (!workerId) return Response.json({ error: 'Create a worker profile first' }, { status: 403 });
      return Response.json(await evaluateWorkerAutomotive(base44, workerId));
    }

    if (action === 'check_job') {
      if (!isAdmin) return Response.json({ error: 'Admin only' }, { status: 403 });
      if (!body.job_id || !body.worker_id) return Response.json({ error: 'job_id and worker_id are required' }, { status: 400 });
      const job = await base44.asServiceRole.entities.Job.get(body.job_id);
      return Response.json(await autoJobGate(base44, job, body.worker_id));
    }

    if (action === 'save_regions') {
      if (!profile) return Response.json({ error: 'Create a worker profile first' }, { status: 403 });
      const incoming = Array.isArray(body.regions) ? body.regions : [];
      const cleaned = incoming
        .map((r) => ({
          worker_id: profile.id,
          worker_email: profile.email || user.email,
          country: r.country || 'US',
          state_abbr: String(r.state_abbr || '').toUpperCase(),
          state_name: r.state_name || '',
          county: r.county || '',
          city: r.city || '',
          zip: r.zip || '',
          radius_miles: Number(r.radius_miles) || 25,
          service_mode: r.service_mode || 'both',
          shop_address: r.shop_address || '',
          services: Array.isArray(r.services) ? r.services : [],
        }))
        .filter((r) => r.state_abbr);

      // Write the new list first, then remove only the worker's own previous entries by id,
      // so a failed save never leaves the worker without regions and no other worker is touched.
      const existing = arr(await base44.asServiceRole.entities.OperatingRegion.filter({ worker_id: profile.id }));
      const previousIds = existing.map((r) => r.id).filter(Boolean);
      if (cleaned.length) {
        await base44.asServiceRole.entities.OperatingRegion.bulkCreate(cleaned);
      }
      if (previousIds.length) {
        await base44.asServiceRole.entities.OperatingRegion.deleteMany({ id: { $in: previousIds } });
      }

      const evaluation = await evaluateWorkerAutomotive(base44, profile.id);
      await stampRegions(base44, profile.id, evaluation);
      return Response.json(evaluation);
    }

    if (action === 'submit_credential') {
      if (!profile) return Response.json({ error: 'Create a worker profile first' }, { status: 403 });
      if (!body.rule_id) return Response.json({ error: 'rule_id is required' }, { status: 400 });
      const rule = await base44.asServiceRole.entities.AutoServiceRule.get(body.rule_id)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!rule) return Response.json({ error: 'Requirement not found' }, { status: 404 });

      const credentialType = {
        business_license: 'business',
        facility_registration: 'business',
        individual_license: 'license',
        certification: 'certification',
        local_permit: 'license',
        insurance: 'insurance',
        mobile_requirement: 'license',
        other: 'license',
      }[rule.requirement_type] || 'license';

      const credential = await base44.asServiceRole.entities.WorkerCredential.create({
        worker_id: profile.id,
        worker_email: profile.email || user.email,
        trade: AUTO_TRADE,
        service: rule.service === 'all' ? 'all' : rule.service,
        rule_id: rule.id,
        credential_type: credentialType,
        license_number: body.license_number || '',
        classification: rule.credential_name,
        issuing_authority: body.issuing_authority || rule.issuing_agency || '',
        state: rule.state_abbr || '',
        expiration_date: body.expiration_date || '',
        file_uri: body.file_uri || '',
        status: 'pending',
        insurer_name: credentialType === 'insurance' ? body.insurer_name || '' : '',
        policy_number: credentialType === 'insurance' ? body.policy_number || '' : '',
        coverage_amount: credentialType === 'insurance' && body.coverage_amount ? Number(body.coverage_amount) : null,
        coverage_type: credentialType === 'insurance' ? body.coverage_type || 'general_liability' : null,
      });

      await notifyAdmins(
        base44,
        'auto_credential_submitted',
        'Automotive credential submitted',
        `${profile.full_name || user.email} submitted ${rule.credential_name} for ${serviceLabel(rule.service)} (${rule.state_abbr || 'Federal'}). Review it in Verification.`,
        '/admin/verifications',
      );

      const evaluation = await evaluateWorkerAutomotive(base44, profile.id);
      await stampRegions(base44, profile.id, evaluation);
      return Response.json({ ok: true, credential, evaluation });
    }

    if (action === 'job_eligibility') {
      const workerId = body.worker_id && isAdmin ? body.worker_id : profile?.id;
      if (!workerId || !body.job_id) return Response.json({ error: 'worker_id and job_id are required' }, { status: 400 });
      const worker = await base44.asServiceRole.entities.WorkerProfile.get(workerId);
      const job = await base44.asServiceRole.entities.Job.get(body.job_id);
      const gate = await autoJobGate(base44, job, worker);
      return Response.json(gate);
    }

    if (!isAdmin) return Response.json({ error: 'Administrator access required' }, { status: 403 });

    if (action === 'upsert_rule') {
      const rule = body.rule || {};
      if (!rule.credential_name) return Response.json({ error: 'credential_name is required' }, { status: 400 });
      if (!rule.requirement_type) return Response.json({ error: 'requirement_type is required' }, { status: 400 });
      const payload = {
        country: rule.country || 'US',
        state_abbr: String(rule.state_abbr || '').toUpperCase(),
        state_name: rule.state_name || '',
        county: rule.county || '',
        city: rule.city || '',
        service: rule.service || 'all',
        requirement_type: rule.requirement_type,
        credential_name: rule.credential_name,
        requirement_reason: rule.requirement_reason || '',
        issuing_agency: rule.issuing_agency || '',
        application_url: rule.application_url || '',
        verification_url: rule.verification_url || '',
        required_documents: rule.required_documents || '',
        expiration_required: Boolean(rule.expiration_required),
        applies_to_modes: Array.isArray(rule.applies_to_modes) ? rule.applies_to_modes : ['both'],
        verification_status: rule.verification_status || 'pending_legal_review',
        official_source: rule.official_source || '',
        effective_date: rule.effective_date || '',
        last_verified_date: rule.last_verified_date || '',
        next_review_date: rule.next_review_date || '',
        pending_changes: rule.pending_changes || '',
        notes: rule.notes || '',
        active: rule.active !== false,
      };
      if (payload.verification_status === 'verified') {
        payload.last_verified_date = payload.last_verified_date || todayISO();
        payload.verified_by = user.email;
      }
      const saved = rule.id
        ? await base44.asServiceRole.entities.AutoServiceRule.update(rule.id, payload)
        : await base44.asServiceRole.entities.AutoServiceRule.create(payload);

      const affected = await recalcForState(base44, payload.state_abbr);
      return Response.json({ ok: true, rule: saved, affected_workers: affected });
    }

    if (action === 'recalculate_all') {
      const regions = arr(await base44.asServiceRole.entities.OperatingRegion.list());
      const workerIds = [...new Set(regions.map((r) => r.worker_id).filter(Boolean))];
      for (const workerId of workerIds) {
        const evaluation = await evaluateWorkerAutomotive(base44, workerId);
        await stampRegions(base44, workerId, evaluation);
      }
      return Response.json({ ok: true, workers_recalculated: workerIds.length });
    }

    if (action === 'region_detail') {
      if (!body.region_id) return Response.json({ error: 'region_id is required' }, { status: 400 });
      const region = await base44.asServiceRole.entities.OperatingRegion.get(body.region_id);
      const rules = arr(await base44.asServiceRole.entities.AutoServiceRule.filter({ active: true }));
      const credentials = arr(await base44.asServiceRole.entities.WorkerCredential.filter({ worker_id: region.worker_id }));
      return Response.json({
        region,
        services: (region.services || []).map((service) => evaluateService({ region, service, rules, credentials })),
      });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message || 'Automotive compliance request failed' }, { status: 500 });
  }
}