import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { notify, audit } from '../../shared/gig.ts';

const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));
const REASONS = ['harassment', 'fake_review', 'discrimination', 'personal_information', 'profanity', 'conflict_of_interest', 'other'];

// Review protection: participants can report a review, administrators decide it.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const action = body.action;
    const isAdmin = user.role === 'admin';

    if (action === 'report_review') {
      const review = await base44.asServiceRole.entities.Review.get(body.review_id)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!review) return Response.json({ error: 'Review not found' }, { status: 404 });
      if (review.reviewer_id === user.id) return Response.json({ error: 'You cannot report your own review' }, { status: 400 });

      const job = review.job_id ? await base44.asServiceRole.entities.Job.get(review.job_id).catch(() => null) : null;
      const participant = Boolean(job) && (job.customer_id === user.id || job.assigned_worker_id === user.id);
      const reviewee = review.reviewee_id === user.id;
      if (!participant && !reviewee && !isAdmin) {
        return Response.json({ error: 'Only the people on this job can report its reviews' }, { status: 403 });
      }

      const reason = REASONS.includes(body.reason) ? body.reason : 'other';
      const existing = arr(await base44.asServiceRole.entities.ReviewReport.filter({ review_id: review.id, reported_by_id: user.id }))
        .filter((r) => r.status === 'open');
      if (existing.length) return Response.json({ error: 'You already reported this review and it is awaiting review' }, { status: 409 });

      const report = await base44.asServiceRole.entities.ReviewReport.create({
        review_id: review.id,
        job_id: review.job_id || '',
        job_title: review.job_title || '',
        review_author_name: review.reviewer_name || '',
        review_rating: Number(review.rating) || 0,
        review_comment: review.comment || '',
        reported_by_id: user.id,
        reported_by_name: user.full_name || user.email,
        reported_by_role: job && job.customer_id === user.id ? 'customer' : (job && job.assigned_worker_id === user.id ? 'worker' : 'admin'),
        reason,
        details: String(body.details || '').slice(0, 2000),
        status: 'open',
      });
      await base44.asServiceRole.entities.Review.update(review.id, { flagged: true }).catch(() => {});
      await audit(base44, user, 'report_review', 'Review', review.id, `reason=${reason}`);
      return Response.json({ ok: true, report });
    }

    if (action === 'admin_moderate') {
      if (!isAdmin) return Response.json({ error: 'Administrator access required' }, { status: 403 });
      const report = await base44.asServiceRole.entities.ReviewReport.get(body.report_id)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!report) return Response.json({ error: 'Report not found' }, { status: 404 });
      if (report.status !== 'open') return Response.json({ error: 'This report was already decided' }, { status: 409 });

      const uphold = body.decision === 'upheld';
      const notes = String(body.notes || '').trim();
      if (notes.length < 5) return Response.json({ error: 'Record the reasoning for this decision' }, { status: 400 });

      const decided = await base44.asServiceRole.entities.ReviewReport.update(report.id, {
        status: uphold ? 'upheld' : 'dismissed',
        resolution_notes: notes,
        reviewed_by: user.email,
        reviewed_date: new Date().toISOString(),
      });

      const review = await base44.asServiceRole.entities.Review.get(report.review_id).catch(() => null);
      if (review) {
        await base44.asServiceRole.entities.Review.update(review.id, uphold ? { hidden: true, flagged: false } : { flagged: false }).catch(() => {});
        // Keep the published rating based only on visible reviews.
        const rows = arr(await base44.asServiceRole.entities.Review.filter({ reviewee_id: review.reviewee_id, reviewer_role: 'customer' }));
        const visible = rows.filter((r) => !r.hidden);
        const profile = arr(await base44.asServiceRole.entities.WorkerProfile.filter({ user_id: review.reviewee_id }))[0];
        if (profile) {
          const avg = visible.length ? visible.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / visible.length : 0;
          await base44.asServiceRole.entities.WorkerProfile.update(profile.id, {
            rating: Math.round(avg * 10) / 10,
            review_count: visible.length,
          }).catch(() => {});
        }
        if (review.reviewer_id) {
          await notify(base44, review.reviewer_id, 'review_moderated', 'Review reviewed by GIG',
            uphold
              ? `A review you left on "${review.job_title || 'a job'}" was removed because it broke the review rules. ${notes}`
              : `A review you left on "${review.job_title || 'a job'}" was reported and reviewed. It stays published. ${notes}`,
            '/my-jobs');
        }
      }
      await notify(base44, report.reported_by_id, 'review_report_update', 'Review report decided',
        uphold ? 'Your report was upheld and the review has been removed.' : 'Your report was reviewed and the review stays published.',
        '/report');
      await audit(base44, user, 'moderate_review_report', 'ReviewReport', report.id, `decision=${body.decision}; ${notes}`);
      return Response.json({ ok: true, report: decided });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    console.error('reviewOps failed', error?.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}