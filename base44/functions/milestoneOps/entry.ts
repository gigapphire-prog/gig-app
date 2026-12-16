import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import {
  MILESTONE_JOBS, MILESTONE_MONTHS, countCompletedJobs, grantIfEligible, rewardForUser,
} from '../../shared/milestones.ts';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    // Reaching the milestone grants the reward automatically, and this also
    // backfills workers whose completed jobs already passed it.
    await grantIfEligible(base44, user.id, user.email);

    const completed = await countCompletedJobs(base44, user.id);
    const reward = await rewardForUser(base44, user.id);
    const active = Boolean(reward?.free_until && new Date(reward.free_until).getTime() > Date.now());

    return Response.json({
      ok: true,
      target: MILESTONE_JOBS,
      months: MILESTONE_MONTHS,
      completed_jobs: completed,
      remaining: Math.max(0, MILESTONE_JOBS - completed),
      progress: Math.min(100, Math.round((completed / MILESTONE_JOBS) * 100)),
      reward: reward || null,
      reward_active: active,
    });
  } catch (error) {
    console.error('milestoneOps failed:', error?.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}