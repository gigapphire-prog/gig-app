// Reward milestones for workers.
// The reward unlocks at 100 completed AND customer-approved jobs, and only once
// every requirement for the worker's own trades is satisfied. Bookings, open
// jobs and unapproved completions never count towards the milestone.
export const MILESTONE_KEY = 'hundred_jobs';
export const MILESTONE_JOBS = 100;
export const MILESTONE_MONTHS = 2;
export const MIN_RELIABILITY_SCORE = 90;

const APPROVED_JOB_STATUSES = ['completed', 'paid'];
const CREDENTIAL_TYPES = ['license', 'certification'];
const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));

export function addMonths(from, months) {
  const date = new Date(from);
  date.setMonth(date.getMonth() + months);
  return date;
}

// A job counts only when the work is finished AND the customer approved it.
export async function countApprovedJobs(base44, userId) {
  if (!userId) return 0;
  const rows = arr(await base44.asServiceRole.entities.Job.filter({ assigned_worker_id: userId }));
  return rows.filter((job) => APPROVED_JOB_STATUSES.includes(job.status) && job.customer_approved === true).length;
}

export async function rewardForUser(base44, userId) {
  if (!userId) return null;
  const rows = arr(await base44.asServiceRole.entities.MilestoneReward.filter({ user_id: userId }));
  return rows.find((reward) => reward.milestone_key === MILESTONE_KEY) || null;
}

// The reward only counts while its window is still open.
export async function activeMilestoneReward(base44, userId) {
  const reward = await rewardForUser(base44, userId);
  if (!reward) return null;
  const until = reward.free_until || reward.commission_free_until;
  if (!until || new Date(until).getTime() <= Date.now()) return null;
  return reward;
}

// Every requirement is checked against real records: approved completions,
// verification, a live credential for each trade the worker actually performs,
// open disputes, and the reliability score.
export async function evaluateMilestones(base44, userId) {
  const empty = { approved_jobs: 0, profile: null, trades: [], requirements: [], unmet: [], eligible: false };
  if (!userId) return empty;

  const [profilePage, credentialPage, disputePage, categoryPage] = await Promise.all([
    base44.asServiceRole.entities.WorkerProfile.filter({ user_id: userId }),
    base44.asServiceRole.entities.WorkerCredential.filter({ worker_id: userId }),
    base44.asServiceRole.entities.Dispute.filter({ against_id: userId }),
    base44.asServiceRole.entities.TradeCategory.filter({ active: true }),
  ]);

  const profile = arr(profilePage)[0] || null;
  const credentials = arr(credentialPage);
  const disputes = arr(disputePage);
  const categories = arr(categoryPage);
  const approvedJobs = await countApprovedJobs(base44, userId);
  const trades = (profile?.trades || []).filter(Boolean);
  const today = new Date().toISOString().slice(0, 10);

  const requirements = [];

  requirements.push({
    key: 'approved_jobs',
    label: `${MILESTONE_JOBS} completed and customer-approved jobs`,
    met: approvedJobs >= MILESTONE_JOBS,
    detail: `${approvedJobs} of ${MILESTONE_JOBS} approved`,
  });

  const verified = profile?.verification_status === 'approved';
  requirements.push({
    key: 'identity_verified',
    label: 'Identity and background verification approved',
    met: verified,
    detail: verified ? 'Approved' : `Verification is ${String(profile?.verification_status || 'not submitted').replace(/_/g, ' ')}`,
  });

  trades.forEach((trade) => {
    const category = categories.find((c) => c.name === trade);
    const credential = credentials.find((cred) => cred.trade === trade
      && cred.status === 'approved'
      && CREDENTIAL_TYPES.includes(cred.credential_type)
      && (!cred.expiration_date || String(cred.expiration_date) >= today));
    requirements.push({
      key: `credential:${trade}`,
      label: category?.required_credential_label
        ? `${trade}: ${category.required_credential_label} on file`
        : `${trade}: license or certification on file`,
      met: Boolean(credential),
      detail: credential ? 'Approved and unexpired' : 'No approved credential for this trade',
    });
  });

  const openDisputes = disputes.filter((d) => ['open', 'investigating'].includes(d.status));
  requirements.push({
    key: 'no_open_disputes',
    label: 'No open disputes against you',
    met: openDisputes.length === 0,
    detail: openDisputes.length ? `${openDisputes.length} open` : 'Clear',
  });

  const reliability = Number(profile?.reliability_score ?? 100);
  requirements.push({
    key: 'reliability',
    label: `Reliability score of ${MIN_RELIABILITY_SCORE} or higher`,
    met: reliability >= MIN_RELIABILITY_SCORE,
    detail: `${Math.round(reliability)} of 100`,
  });

  const unmet = requirements.filter((req) => !req.met);
  return {
    approved_jobs: approvedJobs,
    profile,
    trades,
    requirements,
    unmet,
    eligible: approvedJobs >= MILESTONE_JOBS && unmet.length === 0,
  };
}

// Grants the reward once, automatically, when the approved job count reaches the
// milestone AND every trade requirement is met. Re-checked on every evaluation,
// so a worker who clears a late requirement still gets the reward.
export async function grantIfEligible(base44, userId, email) {
  if (!userId) return null;
  const existing = await rewardForUser(base44, userId);
  if (existing) return existing;
  const evaluation = await evaluateMilestones(base44, userId);
  if (!evaluation.eligible) return null;
  const now = new Date();
  const until = addMonths(now, MILESTONE_MONTHS).toISOString();
  const tradeList = evaluation.trades.join(', ') || 'your trades';
  return base44.asServiceRole.entities.MilestoneReward.create({
    user_id: userId,
    user_email: email || evaluation.profile?.email || '',
    milestone_key: MILESTONE_KEY,
    jobs_completed: evaluation.approved_jobs,
    granted_at: now.toISOString(),
    free_until: until,
    commission_free_until: until,
    months: MILESTONE_MONTHS,
    note: `${evaluation.approved_jobs} completed and customer-approved jobs, with every requirement met for ${tradeList}: both memberships free and 0% commission on general labor for ${MILESTONE_MONTHS} months.`,
  });
}