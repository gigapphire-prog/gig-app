import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { workerCoversState } from '../../shared/compliance.ts';

const OPEN = ['posted', 'applications_received'];

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const page = await base44.asServiceRole.entities.Job.filter({ status: { $in: OPEN } }, { sort: '-created_date', limit: 100 });
    let jobs = Array.isArray(page) ? page : (page?.items || []);

    if (body.trade) jobs = jobs.filter((j) => j.trade === body.trade);
    if (body.urgency) jobs = jobs.filter((j) => j.urgency === body.urgency);
    if (body.zip) jobs = jobs.filter((j) => String(j.zip || '').startsWith(String(body.zip)));
    if (body.city) jobs = jobs.filter((j) => String(j.city || '').toLowerCase().includes(String(body.city).toLowerCase()));
    if (body.state) jobs = jobs.filter((j) => String(j.state || 'AZ').toUpperCase() === String(body.state).toUpperCase());
    if (body.min_budget) jobs = jobs.filter((j) => Number(j.budget || 0) >= Number(body.min_budget));
    if (body.max_budget) jobs = jobs.filter((j) => Number(j.budget || 0) <= Number(body.max_budget));
    if (body.q) {
      const q = String(body.q).toLowerCase();
      jobs = jobs.filter((j) => `${j.title} ${j.description} ${j.trade} ${j.city}`.toLowerCase().includes(q));
    }

    const worker = await base44.asServiceRole.entities.WorkerProfile.filter({ user_id: user.id });
    const workerProfile = (Array.isArray(worker) ? worker : (worker?.items || []))[0];
    let appliedJobIds = [];
    if (workerProfile) {
      const apps = await base44.asServiceRole.entities.JobApplication.filter({ worker_id: workerProfile.id });
      appliedJobIds = (Array.isArray(apps) ? apps : (apps?.items || [])).map((a) => a.job_id);
    }

    // Only surface work in states and trades an administrator has approved.
    const stateRows = await base44.asServiceRole.entities.StateCompliance.list('-created_date', 200);
    const states = Array.isArray(stateRows) ? stateRows : (stateRows?.items || []);
    const approvedStates = new Set(states.filter((s) => s.operational_status === 'approved').map((s) => String(s.state_abbr || '').toUpperCase()));
    const approvedTrades = {};
    states.forEach((s) => { approvedTrades[String(s.state_abbr || '').toUpperCase()] = s.approved_trade_categories || []; });

    jobs = jobs.filter((j) => {
      const abbr = String(j.state || 'AZ').toUpperCase();
      if (!approvedStates.has(abbr)) return false;
      if (!(approvedTrades[abbr] || []).includes(j.trade)) return false;
      if (workerProfile && !workerCoversState(workerProfile, abbr)) return false;
      return true;
    });

    const sanitized = jobs.map((j) => ({
      id: j.id,
      title: j.title,
      trade: j.trade,
      description: j.description,
      city: j.city,
      state: j.state || 'AZ',
      state_name: j.state_name || '',
      zip: j.zip,
      preferred_date: j.preferred_date,
      preferred_time: j.preferred_time,
      duration_hours: j.duration_hours,
      budget: j.budget,
      urgency: j.urgency,
      schedule_option: j.schedule_option,
      booking_mode: j.booking_mode,
      required_skills: j.required_skills || [],
      status: j.status,
      created_date: j.created_date,
      photo_count: Array.isArray(j.photos) ? j.photos.length : 0,
      has_applied: appliedJobIds.includes(j.id),
    }));

    return Response.json({ jobs: sanitized, count: sanitized.length });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}