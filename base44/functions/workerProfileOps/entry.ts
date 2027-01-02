// Worker-owned profile writes.
// Security fields (verification_status, account_status, subscription_status,
// reliability metrics, rating, completed_jobs, user_id) are never accepted from
// the browser: the server sets them here or in adminOps.
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { notifyAdmins } from '../../shared/gig.ts';

const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));

const EDITABLE_FIELDS = [
  'full_name', 'phone', 'photo_url', 'headline', 'bio', 'city', 'state', 'state_name',
  'service_states', 'zip', 'service_radius', 'trades', 'skills', 'years_experience',
  'hourly_rate', 'pricing_type', 'accepts_same_day', 'accepts_advance',
  'availability_summary', 'profile_complete',
];

const pickEditable = (source) => {
  const out = {};
  EDITABLE_FIELDS.forEach((key) => {
    if (source && source[key] !== undefined) out[key] = source[key];
  });
  return out;
};

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const action = String(body.action || 'save');

    const loadOwn = async () => (arr(await base44.asServiceRole.entities.WorkerProfile.filter({ user_id: user.id })))[0] || null;

    if (action === 'save') {
      const fields = pickEditable(body.profile || body);
      const existing = await loadOwn();
      if (existing) {
        const updated = await base44.asServiceRole.entities.WorkerProfile.update(existing.id, fields);
        return Response.json({ ok: true, profile: updated });
      }
      const created = await base44.asServiceRole.entities.WorkerProfile.create({
        ...fields,
        user_id: user.id,
        email: user.email,
        verification_status: 'not_submitted',
        account_status: 'active',
        reliability_score: 100,
      });
      return Response.json({ ok: true, profile: created });
    }

    const profile = await loadOwn();
    if (!profile) return Response.json({ error: 'Create your worker profile first' }, { status: 400 });

    if (action === 'submit_verification') {
      if (profile.account_status === 'suspended') {
        return Response.json({ error: 'Your worker account is suspended' }, { status: 403 });
      }
      if (profile.verification_status === 'approved') {
        return Response.json({ ok: true, profile, unchanged: true });
      }
      const updated = await base44.asServiceRole.entities.WorkerProfile.update(profile.id, {
        verification_status: 'pending',
      });
      await notifyAdmins(base44, 'admin_verification_submitted', 'Verification submitted',
        `${profile.full_name || user.email} submitted their profile for verification.`, '/admin/verifications');
      return Response.json({ ok: true, profile: updated });
    }

    if (action === 'add_credential') {
      const cred = body.credential || {};
      if (!cred.trade || !cred.credential_type) {
        return Response.json({ error: 'Trade and credential type are required' }, { status: 400 });
      }
      const created = await base44.asServiceRole.entities.WorkerCredential.create({
        worker_id: profile.id,
        worker_email: user.email,
        trade: cred.trade,
        credential_type: cred.credential_type,
        license_number: cred.license_number || '',
        classification: cred.classification || '',
        issuing_authority: cred.issuing_authority || '',
        state: cred.state || '',
        expiration_date: cred.expiration_date || null,
        file_uri: cred.file_uri || '',
        insurer_name: cred.insurer_name || '',
        policy_number: cred.policy_number || '',
        coverage_amount: cred.coverage_amount ? Number(cred.coverage_amount) : null,
        coverage_type: cred.coverage_type || null,
        status: 'pending',
      });
      await notifyAdmins(base44, 'admin_credential_submitted', 'Credential submitted',
        `${profile.full_name || user.email} submitted a ${created.credential_type} for ${created.trade}${created.state ? ` in ${created.state}` : ''}.`, '/admin/verifications');
      return Response.json({ ok: true, credential: created });
    }

    if (action === 'add_identity_document') {
      if (!body.document_uri) return Response.json({ error: 'Upload a document first' }, { status: 400 });
      const created = await base44.asServiceRole.entities.VerificationRecord.create({
        worker_id: profile.id,
        worker_email: user.email,
        worker_name: profile.full_name || '',
        type: 'identity',
        status: 'pending',
        document_uri: body.document_uri,
        notes: 'Identity document uploaded',
      });
      await notifyAdmins(base44, 'admin_identity_submitted', 'Identity document submitted',
        `${profile.full_name || user.email} uploaded an identity document for review.`, '/admin/verifications');
      return Response.json({ ok: true, record: created });
    }

    if (action === 'save_availability') {
      const updated = await base44.asServiceRole.entities.WorkerProfile.update(profile.id, {
        service_radius: Number(body.service_radius) || 25,
        availability_summary: String(body.availability_summary || ''),
      });
      return Response.json({ ok: true, profile: updated });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    console.error('workerProfileOps failed:', error?.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}