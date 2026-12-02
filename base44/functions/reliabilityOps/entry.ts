import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { notify, audit } from '../../shared/gig.ts';
import {
  recordReliabilityEvent, tierFor, bookability, clampScore,
  workerProfileForUser, restrictionActive, RESTRICTION_DAYS,
} from '../../shared/reliability.ts';

const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));
const round = (n) => Math.round((Number(n) || 0) * 100) / 100;
const daysFromNow = (days) => new Date(Date.now() + Number(days) * 864e5).toISOString();

const EVENT_FOR_PENALTY = {
  warning: 'warning',
  suspension: 'suspension',
  termination: 'suspension',
  booking_restriction: 'restriction',
  no_show: 'no_show',
  reliability_points: 'violation',
  manual_adjustment: 'documentation',
};

const DEFAULT_POINTS = {
  warning: -2,
  suspension: -15,
  termination: -40,
  booking_restriction: 0,
  no_show: -20,
  reliability_points: -5,
  manual_adjustment: 0,
};

const COMPLAINT_EVENT = {
  work_quality: 'complaint',
  no_show: 'no_show',
  late_arrival: 'late_arrival',
  safety: 'violation',
  fraud: 'violation',
  unprofessional: 'complaint',
  refund: 'complaint',
  other: 'complaint',
};

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const action = body.action;
    if (!action) return Response.json({ error: 'action is required' }, { status: 400 });
    const isAdmin = user.role === 'admin';

    // ---------- Worker view ----------
    if (action === 'my_reliability') {
      const profile = await workerProfileForUser(base44, user.id);
      if (!profile) return Response.json({ error: 'Create a worker profile first' }, { status: 400 });
      const [events, penalties, credentials] = await Promise.all([
        base44.asServiceRole.entities.ReliabilityEvent.filter({ worker_id: user.id }, { sort: '-created_date', limit: 60 }),
        base44.asServiceRole.entities.Penalty.filter({ user_id: user.id }, { sort: '-created_date', limit: 60 }),
        base44.asServiceRole.entities.WorkerCredential.filter({ worker_id: profile.id }, { sort: '-created_date', limit: 60 }),
      ]);
      return Response.json({
        profile: {
          id: profile.id,
          full_name: profile.full_name,
          verification_status: profile.verification_status,
          account_status: profile.account_status,
          reliability_score: clampScore(profile.reliability_score),
          tier: tierFor(profile.reliability_score),
          completed_jobs: Number(profile.completed_jobs) || 0,
          jobs_accepted: Number(profile.jobs_accepted) || 0,
          last_minute_cancellations: Number(profile.last_minute_cancellations) || 0,
          no_shows: Number(profile.no_shows) || 0,
          late_arrivals: Number(profile.late_arrivals) || 0,
          complaints_count: Number(profile.complaints_count) || 0,
          warnings_count: Number(profile.warnings_count) || 0,
          violations_count: Number(profile.violations_count) || 0,
          booking_restricted_until: profile.booking_restricted_until || '',
          restriction_reason: profile.restriction_reason || '',
        },
        events: arr(events),
        penalties: arr(penalties),
        credentials: arr(credentials).map((c) => ({
          id: c.id,
          credential_type: c.credential_type,
          trade: c.trade,
          status: c.status,
          expiration_date: c.expiration_date || '',
          insurer_name: c.insurer_name || '',
          policy_number: c.policy_number || '',
        })),
      });
    }

    if (action === 'dispute_penalty') {
      if (!body.penalty_id || !body.reason) return Response.json({ error: 'penalty_id and reason are required' }, { status: 400 });
      const penalty = await base44.asServiceRole.entities.Penalty.get(body.penalty_id).catch(() => null);
      if (!penalty) return Response.json({ error: 'Penalty not found' }, { status: 404 });
      if (penalty.user_id !== user.id) return Response.json({ error: 'You can only dispute your own penalties' }, { status: 403 });
      if (['waived', 'disputed'].includes(penalty.status)) {
        return Response.json({ error: `This penalty is already ${penalty.status}` }, { status: 409 });
      }
      const updated = await base44.asServiceRole.entities.Penalty.update(penalty.id, {
        status: 'disputed',
        dispute_reason: body.reason,
        disputed_at: new Date().toISOString(),
      });
      await audit(base44, user, 'dispute_penalty', 'Penalty', penalty.id, body.reason);
      return Response.json({ ok: true, penalty: updated });
    }

    if (action === 'report_problem') {
      const jobId = body.job_id;
      if (!jobId || !body.reason) return Response.json({ error: 'job_id and reason are required' }, { status: 400 });
      const job = await base44.asServiceRole.entities.Job.get(jobId).catch(() => null);
      if (!job) return Response.json({ error: 'Job not found' }, { status: 404 });
      const isCustomer = job.customer_id === user.id;
      const isWorker = job.assigned_worker_id === user.id;
      if (!isCustomer && !isWorker) return Response.json({ error: 'Only the customer or assigned worker can report on this job' }, { status: 403 });

      const complaintType = body.complaint_type || 'other';
      const againstId = isCustomer ? (job.assigned_worker_id || '') : (job.customer_id || '');
      const dispute = await base44.asServiceRole.entities.Dispute.create({
        job_id: job.id,
        job_title: job.title,
        booking_id: body.booking_id || '',
        raised_by_id: user.id,
        raised_by_name: user.full_name || user.email,
        raised_by_role: isCustomer ? 'customer' : 'worker',
        against_id: againstId,
        complaint_type: complaintType,
        reason: body.reason,
        details: body.details || '',
        photos: Array.isArray(body.photos) ? body.photos : [],
        status: 'open',
      });

      // A customer complaint against a worker moves the worker's reliability score.
      if (isCustomer && againstId) {
        const result = await recordReliabilityEvent(base44, {
          worker_id: againstId,
          event_type: COMPLAINT_EVENT[complaintType] || 'complaint',
          job_id: job.id,
          dispute_id: dispute.id,
          notes: `Customer report: ${complaintType.replace(/_/g, ' ')}`,
          source: 'customer',
          created_by_email: user.email,
        });
        if (result.event) {
          await base44.asServiceRole.entities.Dispute.update(dispute.id, { reliability_recorded: true }).catch(() => {});
        }
      }

      if (againstId) {
        await notify(base44, againstId, 'complaint_filed', 'A problem was reported',
          `A report was filed on "${job.title}". GIG support will review it.`, `/jobs/${job.id}`);
      }
      await audit(base44, user, 'report_problem', 'Dispute', dispute.id, `${complaintType}: ${body.reason}`);
      return Response.json({ ok: true, dispute });
    }

    // ---------- Admin ----------
    if (!isAdmin) return Response.json({ error: 'Administrator access required' }, { status: 403 });

    if (action === 'admin_overview') {
      const soon = new Date(Date.now() + 45 * 864e5).toISOString().slice(0, 10);
      const [workers, disputes, penalties, credentials, events] = await Promise.all([
        base44.asServiceRole.entities.WorkerProfile.list('-created_date', 400),
        base44.asServiceRole.entities.Dispute.filter({ status: { $in: ['open', 'investigating'] } }, { sort: '-created_date', limit: 100 }),
        base44.asServiceRole.entities.Penalty.filter({ status: { $in: ['recorded', 'charged', 'disputed'] } }, { sort: '-created_date', limit: 100 }),
        base44.asServiceRole.entities.WorkerCredential.list('-created_date', 400),
        base44.asServiceRole.entities.ReliabilityEvent.list('-created_date', 60),
      ]);
      return Response.json({
        workers: arr(workers).map((w) => ({
          id: w.id,
          user_id: w.user_id,
          full_name: w.full_name,
          email: w.email,
          verification_status: w.verification_status,
          account_status: w.account_status,
          reliability_score: clampScore(w.reliability_score),
          tier: tierFor(w.reliability_score),
          completed_jobs: Number(w.completed_jobs) || 0,
          last_minute_cancellations: Number(w.last_minute_cancellations) || 0,
          no_shows: Number(w.no_shows) || 0,
          complaints_count: Number(w.complaints_count) || 0,
          warnings_count: Number(w.warnings_count) || 0,
          booking_restricted_until: w.booking_restricted_until || '',
          restriction_reason: w.restriction_reason || '',
          suspended_reason: w.suspended_reason || '',
        })),
        disputes: arr(disputes),
        penalties: arr(penalties),
        expiring: arr(credentials)
          .filter((c) => c.expiration_date && c.expiration_date <= soon && c.status !== 'rejected')
          .map((c) => ({
            id: c.id,
            worker_id: c.worker_id,
            worker_email: c.worker_email,
            credential_type: c.credential_type,
            trade: c.trade,
            expiration_date: c.expiration_date,
            status: c.status,
            insurer_name: c.insurer_name || '',
          })),
        events: arr(events),
      });
    }

    if (action === 'record_event') {
      if (!body.worker_profile_id || !body.event_type) {
        return Response.json({ error: 'worker_profile_id and event_type are required' }, { status: 400 });
      }
      const result = await recordReliabilityEvent(base44, {
        worker_profile_id: body.worker_profile_id,
        event_type: body.event_type,
        points: body.points,
        notes: body.notes || '',
        job_id: body.job_id || '',
        source: 'admin',
        created_by_email: user.email,
      });
      if (!result.event) return Response.json({ error: 'Worker profile not found' }, { status: 404 });
      await audit(base44, user, 'record_reliability_event', 'WorkerProfile', body.worker_profile_id, `${body.event_type} ${body.points ?? ''}`.trim());
      return Response.json({ ok: true, event: result.event, profile: result.profile });
    }

    if (action === 'apply_penalty') {
      const profile = await base44.asServiceRole.entities.WorkerProfile.get(body.worker_profile_id).catch(() => null);
      if (!profile) return Response.json({ error: 'Worker profile not found' }, { status: 404 });
      if (!body.penalty_type || !body.reason) return Response.json({ error: 'penalty_type and reason are required' }, { status: 400 });

      const penaltyType = body.penalty_type;
      const days = Number(body.duration_days) || RESTRICTION_DAYS;
      const points = body.points === undefined || body.points === null ? DEFAULT_POINTS[penaltyType] ?? 0 : Number(body.points);

      const penalty = await base44.asServiceRole.entities.Penalty.create({
        user_id: profile.user_id,
        user_email: profile.email || '',
        user_role: 'worker',
        penalty_type: penaltyType,
        amount: round(body.amount || 0),
        points: Math.abs(Number(body.points) || 0),
        reason: body.reason,
        status: ['warning', 'manual_adjustment'].includes(penaltyType) ? 'recorded' : 'charged',
        tier_label: penaltyType.replace(/_/g, ' '),
        state: body.state || '',
        legal_basis: body.legal_basis || 'Administrator review under the platform reliability policy',
        recorded_by: user.email,
        expires_at: ['booking_restriction', 'suspension'].includes(penaltyType) ? daysFromNow(days) : '',
      });

      const patch = {};
      if (penaltyType === 'suspension') {
        patch.account_status = 'suspended';
        patch.suspended_reason = body.reason;
      }
      if (penaltyType === 'termination') {
        patch.account_status = 'suspended';
        patch.suspended_reason = `Account terminated after review: ${body.reason}`;
        patch.booking_restricted_until = '';
      }
      if (penaltyType === 'booking_restriction') {
        patch.booking_restricted_until = daysFromNow(days);
        patch.restriction_reason = body.reason;
      }
      if (Object.keys(patch).length) {
        await base44.asServiceRole.entities.WorkerProfile.update(profile.id, patch);
      }

      await recordReliabilityEvent(base44, {
        worker_profile_id: profile.id,
        event_type: EVENT_FOR_PENALTY[penaltyType] || 'warning',
        points,
        penalty_id: penalty.id,
        notes: body.reason,
        source: 'admin',
        created_by_email: user.email,
      });
      await notify(base44, profile.user_id, 'penalty_applied', `Penalty: ${penaltyType.replace(/_/g, ' ')}`,
        `${body.reason} You can review and dispute this penalty from your reliability page.`, '/reliability', profile.email);
      await audit(base44, user, 'apply_penalty', 'Penalty', penalty.id, `${penaltyType}: ${body.reason}`);
      return Response.json({ ok: true, penalty });
    }

    if (action === 'resolve_penalty') {
      const penalty = await base44.asServiceRole.entities.Penalty.get(body.penalty_id).catch(() => null);
      if (!penalty) return Response.json({ error: 'Penalty not found' }, { status: 404 });
      const status = body.status;
      if (!['waived', 'charged', 'recorded'].includes(status)) {
        return Response.json({ error: 'status must be waived, charged or recorded' }, { status: 400 });
      }
      const updated = await base44.asServiceRole.entities.Penalty.update(penalty.id, {
        status,
        review_notes: body.notes || '',
        reviewed_by: user.email,
        resolution: body.notes || '',
        resolved_at: new Date().toISOString(),
      });
      const restore = Number(body.restore_points) || 0;
      if (status === 'waived' && penalty.user_role === 'worker') {
        const profile = await workerProfileForUser(base44, penalty.user_id);
        if (profile) {
          await recordReliabilityEvent(base44, {
            worker_profile_id: profile.id,
            event_type: 'penalty_waived',
            points: restore,
            penalty_id: penalty.id,
            notes: `Penalty waived${body.notes ? `: ${body.notes}` : ''}${restore ? ` (${restore} points restored)` : ''}`,
            source: 'admin',
            created_by_email: user.email,
          });
        }
      }
      await notify(base44, penalty.user_id, 'penalty_reviewed', 'Penalty reviewed',
        `Your penalty was ${status}${body.notes ? `: ${body.notes}` : ''}.`, '/reliability', penalty.user_email);
      await audit(base44, user, 'resolve_penalty', 'Penalty', penalty.id, `${status}: ${body.notes || ''}`);
      return Response.json({ ok: true, penalty: updated });
    }

    if (action === 'lift_restriction') {
      const profile = await base44.asServiceRole.entities.WorkerProfile.get(body.worker_profile_id).catch(() => null);
      if (!profile) return Response.json({ error: 'Worker profile not found' }, { status: 404 });
      await base44.asServiceRole.entities.WorkerProfile.update(profile.id, {
        booking_restricted_until: '',
        restriction_reason: '',
      });
      await recordReliabilityEvent(base44, {
        worker_profile_id: profile.id,
        event_type: 'restriction_lifted',
        points: 0,
        notes: body.notes || 'Booking restriction lifted by administrator',
        source: 'admin',
        created_by_email: user.email,
      });
      await notify(base44, profile.user_id, 'restriction_lifted', 'Bookings resumed',
        'Your booking restriction has been lifted. You can accept work again.', '/available-jobs', profile.email);
      await audit(base44, user, 'lift_restriction', 'WorkerProfile', profile.id, body.notes || '');
      return Response.json({ ok: true });
    }

    if (action === 'reinstate') {
      const profile = await base44.asServiceRole.entities.WorkerProfile.get(body.worker_profile_id).catch(() => null);
      if (!profile) return Response.json({ error: 'Worker profile not found' }, { status: 404 });
      await base44.asServiceRole.entities.WorkerProfile.update(profile.id, {
        account_status: 'active',
        suspended_reason: '',
        booking_restricted_until: '',
        restriction_reason: '',
      });
      await recordReliabilityEvent(base44, {
        worker_profile_id: profile.id,
        event_type: 'reinstatement',
        points: 0,
        notes: body.notes || 'Account reinstated after review',
        source: 'admin',
        created_by_email: user.email,
      });
      await notify(base44, profile.user_id, 'account_reinstated', 'Account reinstated',
        'Your account has been reinstated after review.', '/worker', profile.email);
      await audit(base44, user, 'reinstate_worker', 'WorkerProfile', profile.id, body.notes || '');
      return Response.json({ ok: true });
    }

    if (action === 'sweep_documents') {
      const today = new Date().toISOString().slice(0, 10);
      const credentials = arr(await base44.asServiceRole.entities.WorkerCredential.list('-created_date', 500));
      const expired = credentials.filter((c) => c.expiration_date && c.expiration_date < today && c.status !== 'expired' && c.status !== 'rejected');
      for (const credential of expired) {
        await base44.asServiceRole.entities.WorkerCredential.update(credential.id, {
          status: 'expired',
          review_notes: `Expired on ${credential.expiration_date}. Upload a current document.`,
        });
        const profile = await base44.asServiceRole.entities.WorkerProfile.get(credential.worker_id).catch(() => null);
        if (profile) {
          await recordReliabilityEvent(base44, {
            worker_profile_id: profile.id,
            event_type: 'documentation',
            points: 0,
            notes: `${credential.credential_type} expired on ${credential.expiration_date}`,
            source: 'system',
          });
          await notify(base44, profile.user_id, 'credential_expired', 'Documentation expired',
            `Your ${credential.credential_type} for ${credential.trade} expired on ${credential.expiration_date}. Upload a current document to stay bookable.`,
            '/verification', profile.email);
        }
      }
      await audit(base44, user, 'sweep_documents', 'WorkerCredential', 'batch', `${expired.length} expired documents flagged`);
      return Response.json({ ok: true, expired: expired.length });
    }

    if (action === 'worker_detail') {
      const profile = await base44.asServiceRole.entities.WorkerProfile.get(body.worker_profile_id).catch(() => null);
      if (!profile) return Response.json({ error: 'Worker profile not found' }, { status: 404 });
      const [events, penalties, credentials] = await Promise.all([
        base44.asServiceRole.entities.ReliabilityEvent.filter({ worker_id: profile.user_id }, { sort: '-created_date', limit: 60 }),
        base44.asServiceRole.entities.Penalty.filter({ user_id: profile.user_id }, { sort: '-created_date', limit: 60 }),
        base44.asServiceRole.entities.WorkerCredential.filter({ worker_id: profile.id }, { sort: '-created_date', limit: 60 }),
      ]);
      const gate = await bookability(base44, profile.user_id);
      return Response.json({
        profile,
        bookable: gate.ok,
        bookable_reason: gate.ok ? '' : gate.error,
        restricted: restrictionActive(profile),
        events: arr(events),
        penalties: arr(penalties),
        credentials: arr(credentials),
      });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    console.error('reliabilityOps failed', error?.message, error?.stack);
    return Response.json({ error: error?.message || 'Reliability request failed' }, { status: 500 });
  }
}