import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const PUBLIC_FIELDS = [
  'id', 'user_id', 'full_name', 'photo_url', 'headline', 'bio', 'city', 'state', 'state_name', 'service_states', 'zip', 'service_radius', 'trades',
  'skills', 'years_experience', 'hourly_rate', 'pricing_type', 'accepts_same_day', 'accepts_advance',
  'verification_status', 'rating', 'review_count', 'completed_jobs', 'availability_summary', 'subscription_status', 'reliability_score',
];

function pick(worker) {
  const out = {};
  PUBLIC_FIELDS.forEach((f) => { out[f] = worker[f]; });
  out.trades = worker.trades || [];
  out.skills = worker.skills || [];
  return out;
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));

    if (body.id || body.user_id) {
      let worker = null;
      if (body.id) {
        worker = await base44.asServiceRole.entities.WorkerProfile.get(body.id)
          .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      } else {
        const rows = await base44.asServiceRole.entities.WorkerProfile.filter({ user_id: body.user_id });
        worker = (Array.isArray(rows) ? rows : (rows?.items || []))[0] || null;
      }
      if (!worker || worker.account_status === 'suspended') return Response.json({ error: 'Worker not found' }, { status: 404 });
      if (worker.verification_status !== 'approved' && worker.user_id !== user.id && user.role !== 'admin') {
        return Response.json({ error: 'Worker not found' }, { status: 404 });
      }
      const availability = await base44.asServiceRole.entities.WorkerAvailability.filter({ worker_id: worker.id });
      const credentials = await base44.asServiceRole.entities.WorkerCredential.filter({ worker_id: worker.id, status: 'approved' });
      const credList = (Array.isArray(credentials) ? credentials : (credentials?.items || [])).map((c) => ({
        id: c.id, trade: c.trade, credential_type: c.credential_type, license_number: c.license_number,
        classification: c.classification, issuing_authority: c.issuing_authority, expiration_date: c.expiration_date,
      }));
      return Response.json({
        worker: pick(worker),
        availability: Array.isArray(availability) ? availability : (availability?.items || []),
        credentials: credList,
      });
    }

    const page = await base44.asServiceRole.entities.WorkerProfile.filter({ verification_status: 'approved' }, { sort: '-rating', limit: 100 });
    let workers = Array.isArray(page) ? page : (page?.items || []);
    workers = workers.filter((w) => w.account_status !== 'suspended');

    if (body.trade) workers = workers.filter((w) => (w.trades || []).includes(body.trade));
    if (body.zip) workers = workers.filter((w) => String(w.zip || '').startsWith(String(body.zip)));
    if (body.city) workers = workers.filter((w) => String(w.city || '').toLowerCase().includes(String(body.city).toLowerCase()));
    if (body.state) workers = workers.filter((w) => {
      const abbr = String(body.state).toUpperCase();
      const states = (w.service_states || []).map((s) => String(s).toUpperCase());
      if (states.length) return states.includes(abbr);
      return String(w.state || '').toUpperCase() === abbr;
    });
    if (body.q) {
      const q = String(body.q).toLowerCase();
      workers = workers.filter((w) => `${w.full_name} ${w.headline} ${(w.trades || []).join(' ')} ${(w.skills || []).join(' ')}`.toLowerCase().includes(q));
    }
    if (body.max_rate) workers = workers.filter((w) => Number(w.hourly_rate || 0) <= Number(body.max_rate));
    if (body.same_day) workers = workers.filter((w) => w.accepts_same_day);

    return Response.json({ workers: workers.map(pick), count: workers.length });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}