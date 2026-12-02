import { notify } from './gig.ts';

const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));

/** Score movement for each reliability event. Accepting a job is neutral until it is completed. */
export const EVENT_WEIGHTS = {
  job_accepted: 0,
  job_completed: 2,
  late_cancellation: -8,
  no_show: -20,
  late_arrival: -3,
  complaint: -6,
  review_positive: 2,
  review_negative: -5,
  violation: -10,
  warning: -2,
  restriction: 0,
  restriction_lifted: 0,
  suspension: -15,
  reinstatement: 0,
  penalty_waived: 0,
  documentation: 0,
};

/** Counters kept on the worker profile so admins can see the pattern, not just the score. */
export const COUNTER_FIELD = {
  job_accepted: 'jobs_accepted',
  job_completed: 'completed_jobs',
  late_cancellation: 'last_minute_cancellations',
  no_show: 'no_shows',
  late_arrival: 'late_arrivals',
  complaint: 'complaints_count',
  violation: 'violations_count',
  warning: 'warnings_count',
};

export const RESTRICTION_THRESHOLD = 50;
export const RESTRICTION_DAYS = 7;

export function clampScore(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 100;
  return Math.max(0, Math.min(100, Math.round(n)));
}

export function tierFor(score) {
  const s = clampScore(score);
  if (s >= 90) return { key: 'excellent', label: 'Excellent', note: 'Priority visibility in the marketplace' };
  if (s >= 75) return { key: 'reliable', label: 'Reliable', note: 'Good standing' };
  if (s >= 60) return { key: 'watch', label: 'Under watch', note: 'Improve completion and punctuality' };
  return { key: 'at_risk', label: 'At risk', note: 'New bookings may be paused pending review' };
}

export async function workerProfileForUser(base44, userId) {
  const rows = arr(await base44.asServiceRole.entities.WorkerProfile.filter({ user_id: userId }));
  return rows[0] || null;
}

export function restrictionActive(profile) {
  return Boolean(profile?.booking_restricted_until && new Date(profile.booking_restricted_until) > new Date());
}

/** Blocking check used before a worker may accept or be assigned work. */
export async function bookability(base44, workerUserId) {
  const profile = await workerProfileForUser(base44, workerUserId);
  if (!profile) return { ok: false, error: 'Worker profile not found' };
  if (profile.account_status === 'suspended') {
    return { ok: false, error: profile.suspended_reason || 'This worker account is suspended' };
  }
  if (restrictionActive(profile)) {
    const until = new Date(profile.booking_restricted_until).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return { ok: false, error: `This worker's bookings are paused until ${until} pending a reliability review` };
  }
  return { ok: true, profile };
}

/**
 * Records one reliability event, moves the score, keeps the counters and pauses bookings
 * when the score falls below the threshold. Never suspends an account automatically.
 */
export async function recordReliabilityEvent(base44, input) {
  const profile = input.worker_profile_id
    ? await base44.asServiceRole.entities.WorkerProfile.get(input.worker_profile_id).catch(() => null)
    : await workerProfileForUser(base44, input.worker_id);
  if (!profile) return { event: null, profile: null, restricted: false };

  const points = input.points === undefined || input.points === null
    ? (EVENT_WEIGHTS[input.event_type] ?? 0)
    : Number(input.points);
  const before = clampScore(profile.reliability_score);
  const after = clampScore(before + points);
  const patch = { reliability_score: after, reliability_updated_at: new Date().toISOString() };

  const counter = COUNTER_FIELD[input.event_type];
  if (counter) patch[counter] = Number(profile[counter] || 0) + 1;

  const pauseTypes = ['restriction', 'suspension', 'reinstatement', 'restriction_lifted', 'penalty_waived'];
  const shouldPause = after < RESTRICTION_THRESHOLD
    && !restrictionActive(profile)
    && !pauseTypes.includes(input.event_type);
  if (shouldPause) {
    patch.booking_restricted_until = new Date(Date.now() + RESTRICTION_DAYS * 864e5).toISOString();
    patch.restriction_reason = `Reliability score fell to ${after}. New bookings are paused for review.`;
  }

  const updated = await base44.asServiceRole.entities.WorkerProfile.update(profile.id, patch);

  const event = await base44.asServiceRole.entities.ReliabilityEvent.create({
    worker_id: profile.user_id,
    worker_profile_id: profile.id,
    worker_email: profile.email || input.worker_email || '',
    event_type: input.event_type,
    points,
    score_after: after,
    job_id: input.job_id || '',
    booking_id: input.booking_id || '',
    penalty_id: input.penalty_id || '',
    dispute_id: input.dispute_id || '',
    notes: input.notes || '',
    source: input.source || 'system',
    created_by_email: input.created_by_email || '',
  });

  if (shouldPause) {
    await recordReliabilityEvent(base44, {
      worker_profile_id: profile.id,
      worker_id: profile.user_id,
      event_type: 'restriction',
      points: 0,
      notes: patch.restriction_reason,
      source: 'system',
    });
    await notify(base44, profile.user_id, 'reliability_restriction', 'Bookings paused',
      patch.restriction_reason, '/reliability', profile.email);
  } else if (points < 0) {
    await notify(base44, profile.user_id, 'reliability_update', 'Reliability updated',
      `${points} points on your reliability score: ${input.notes || input.event_type.replace(/_/g, ' ')}. You can review and dispute penalties from your reliability page.`,
      '/reliability', profile.email);
  }

  return { event, profile: updated, restricted: shouldPause };
}