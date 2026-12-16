// Reward milestones for workers.
// At 100 completed jobs a worker unlocks two months of both memberships free
// and no GIG commission on general labor for the same two months.
export const MILESTONE_KEY = 'hundred_jobs';
export const MILESTONE_JOBS = 100;
export const MILESTONE_MONTHS = 2;

const COMPLETED_STATUSES = ['completed', 'paid'];
const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));

export function addMonths(from, months) {
  const date = new Date(from);
  date.setMonth(date.getMonth() + months);
  return date;
}

export async function countCompletedJobs(base44, userId) {
  if (!userId) return 0;
  const rows = arr(await base44.asServiceRole.entities.Job.filter({ assigned_worker_id: userId }));
  return rows.filter((job) => COMPLETED_STATUSES.includes(job.status)).length;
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

// Grants the reward once, automatically, when the job count reaches the milestone.
export async function grantIfEligible(base44, userId, email) {
  if (!userId) return null;
  const existing = await rewardForUser(base44, userId);
  if (existing) return existing;
  const completed = await countCompletedJobs(base44, userId);
  if (completed < MILESTONE_JOBS) return null;
  const now = new Date();
  const until = addMonths(now, MILESTONE_MONTHS).toISOString();
  return base44.asServiceRole.entities.MilestoneReward.create({
    user_id: userId,
    user_email: email || '',
    milestone_key: MILESTONE_KEY,
    jobs_completed: completed,
    granted_at: now.toISOString(),
    free_until: until,
    commission_free_until: until,
    months: MILESTONE_MONTHS,
    note: `${completed} completed jobs: both memberships free and 0% commission on general labor for ${MILESTONE_MONTHS} months.`,
  });
}