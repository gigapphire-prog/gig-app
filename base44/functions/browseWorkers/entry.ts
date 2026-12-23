import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const PUBLIC_FIELDS = [
  'id', 'user_id', 'full_name', 'photo_url', 'headline', 'bio', 'city', 'state', 'state_name', 'service_states', 'zip', 'service_radius', 'trades',
  'skills', 'years_experience', 'hourly_rate', 'pricing_type', 'accepts_same_day', 'accepts_advance',
  'verification_status', 'rating', 'review_count', 'completed_jobs', 'availability_summary', 'subscription_status', 'reliability_score',
];

const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));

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
      // License numbers and issuing details stay with the worker who owns them and with admins.
      // Anyone else sees only that an approved credential exists, which is all a booking needs.
      const canSeeLicenseDetails = worker.user_id === user.id || user.role === 'admin';
      const credList = (Array.isArray(credentials) ? credentials : (credentials?.items || [])).map((c) => ({
        id: c.id,
        trade: c.trade,
        credential_type: c.credential_type,
        status: c.status,
        expiration_date: c.expiration_date,
        has_approved_license: Boolean(c.license_number),
        ...(canSeeLicenseDetails ? {
          license_number: c.license_number,
          classification: c.classification,
          issuing_authority: c.issuing_authority,
        } : {}),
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

    // Ranking follows the marketplace priority: verified qualifications first, then
    // distance, availability, experience, customer ratings and finally price.
    // A worker without the credential the trade requires is never recommended,
    // however close they are.
    const trade = body.trade ? String(body.trade) : '';
    const stateAbbr = body.state ? String(body.state).toUpperCase() : '';
    const zip = body.zip ? String(body.zip) : '';
    const city = body.city ? String(body.city).toLowerCase() : '';
    const budget = Number(body.budget || body.max_rate || 0);

    const credentialsByWorker = {};
    const availabilityByWorker = {};
    if (workers.length) {
      const today = new Date().toISOString().slice(0, 10);
      const creds = arr(await base44.asServiceRole.entities.WorkerCredential.filter({ status: 'approved' }));
      creds.forEach((cred) => {
        if (cred.expiration_date && String(cred.expiration_date) < today) return;
        if (!['license', 'certification'].includes(cred.credential_type)) return;
        (credentialsByWorker[cred.worker_id] = credentialsByWorker[cred.worker_id] || []).push(cred);
      });
      const availability = arr(await base44.asServiceRole.entities.WorkerAvailability.list('-created_date', 500));
      availability.forEach((row) => {
        (availabilityByWorker[row.worker_id] = availabilityByWorker[row.worker_id] || []).push(row);
      });
    }

    const qualifiedForTrade = (worker) => {
      if (!trade) return true;
      const creds = credentialsByWorker[worker.id] || [];
      return creds.some((cred) => cred.trade === trade
        && (!stateAbbr || !cred.state || String(cred.state).toUpperCase() === stateAbbr));
    };

    const qualified = workers.filter(qualifiedForTrade);
    const hiddenUnqualified = workers.length - qualified.length;

    const scoreWorker = (worker) => {
      let score = 0;
      const reasons = [];

      // 1. Actual qualifications and verified credentials.
      const creds = credentialsByWorker[worker.id] || [];
      const forTrade = creds.filter((cred) => cred.trade === trade
        && (!stateAbbr || !cred.state || String(cred.state).toUpperCase() === stateAbbr));
      if (forTrade.length) {
        score += 50;
        reasons.push(`approved ${forTrade[0].credential_type} on file`);
      }

      // 2. Distance from the job: same ZIP area, then same city, then same state.
      const workerZip = String(worker.zip || '');
      if (zip && workerZip && workerZip.slice(0, 3) === zip.slice(0, 3)) {
        score += 20;
        reasons.push('in the same ZIP area');
      } else if (city && String(worker.city || '').toLowerCase() === city) {
        score += 14;
        reasons.push(`based in ${worker.city}`);
      } else if (stateAbbr) {
        score += 8;
        reasons.push(`works ${stateAbbr}`);
      }

      // 3. Availability.
      const hasAvailability = (availabilityByWorker[worker.id] || []).length > 0;
      if (worker.accepts_same_day && (body.same_day || body.urgency === 'same_day')) {
        score += 12;
        reasons.push('takes same-day work');
      } else if (hasAvailability) {
        score += 8;
        reasons.push('availability posted');
      }

      // 4. Relevant experience.
      const years = Number(worker.years_experience || 0);
      const completedJobs = Number(worker.completed_jobs || 0);
      score += Math.min(10, years);
      score += Math.min(5, completedJobs / 20);
      if (years >= 3) reasons.push(`${years} years experience`);

      // 5. Customer ratings.
      score += (Number(worker.rating || 0) / 5) * 8;
      score += Math.min(2, Number(worker.review_count || 0) / 10);
      if (Number(worker.rating || 0) >= 4.5 && Number(worker.review_count || 0) > 0) {
        reasons.push(`${worker.rating} stars from ${worker.review_count} reviews`);
      }

      // 6. Pricing against the job budget or rate ceiling.
      const rate = Number(worker.hourly_rate || 0);
      if (budget && rate) {
        if (rate <= budget) {
          score += 5;
          reasons.push(`$${rate}/hr fits the budget`);
        } else {
          score -= 5;
          reasons.push(`$${rate}/hr is above the budget`);
        }
      }

      return { match_score: Math.round(score * 10) / 10, match_reasons: reasons };
    };

    const ranked = qualified
      .map((worker) => ({ worker, ...scoreWorker(worker) }))
      .sort((a, b) => b.match_score - a.match_score
        || Number(b.worker.rating || 0) - Number(a.worker.rating || 0));

    return Response.json({
      workers: ranked.map((row) => ({ ...pick(row.worker), match_score: row.match_score, match_reasons: row.match_reasons })),
      count: ranked.length,
      hidden_unqualified: hiddenUnqualified,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}