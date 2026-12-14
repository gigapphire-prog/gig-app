import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { notify } from '../../shared/gig.ts';

const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));

// Tells verified workers whose trade and operating states match a newly posted job.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    if (!body.job_id) return Response.json({ error: 'job_id is required' }, { status: 400 });

    const job = await base44.asServiceRole.entities.Job.get(body.job_id)
      .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!job) return Response.json({ error: 'Job not found' }, { status: 404 });
    if (job.customer_id !== user.id && user.role !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }
    // A direct booking already tells the chosen worker.
    if (job.booking_mode === 'direct' || job.assigned_worker_id) return Response.json({ notified: 0 });

    const stateAbbr = String(job.state || '').toUpperCase();
    const page = await base44.asServiceRole.entities.WorkerProfile.filter(
      { verification_status: 'approved' },
      { limit: 200 },
    );

    const matches = arr(page).filter((worker) => {
      if (!worker.user_id || worker.user_id === job.customer_id) return false;
      if (worker.account_status === 'suspended') return false;
      if (!(worker.trades || []).includes(job.trade)) return false;
      const states = (worker.service_states || []).map((s) => String(s).toUpperCase());
      if (states.length) return states.includes(stateAbbr);
      return String(worker.state || '').toUpperCase() === stateAbbr;
    }).slice(0, 50);

    const where = job.city ? `${job.city}, ${stateAbbr}` : stateAbbr;
    const budget = Number(job.budget || 0);

    for (const worker of matches) {
      await notify(
        base44,
        worker.user_id,
        'new_job',
        'New job in your area',
        `${job.title} in ${where}${budget > 0 ? ` — budget $${budget.toFixed(2)}` : ''}. Open the job to apply.`,
        `/jobs/${job.id}`,
        worker.email,
      );
    }

    return Response.json({ notified: matches.length });
  } catch (error) {
    console.error('notifyJobPosted failed', error?.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}