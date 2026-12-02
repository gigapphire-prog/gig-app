import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { notify, getSettings, audit } from '../../shared/gig.ts';
import { cancellationTerms } from '../../shared/compliance.ts';

const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const { action, job_id } = body;
    if (!action || !job_id) return Response.json({ error: 'action and job_id are required' }, { status: 400 });

    const job = await base44.asServiceRole.entities.Job.get(job_id).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!job) return Response.json({ error: 'Job not found' }, { status: 404 });

    const isCustomer = job.customer_id === user.id;
    const isWorker = job.assigned_worker_id === user.id;
    const isAdmin = user.role === 'admin';
    if (!isCustomer && !isWorker && !isAdmin) return Response.json({ error: 'Forbidden' }, { status: 403 });

    const bookings = await base44.asServiceRole.entities.Booking.filter({ job_id: job.id });
    const booking = (Array.isArray(bookings) ? bookings : (bookings?.items || []))[0];

    const syncBooking = async (status, extra = {}) => {
      if (!booking) return;
      await base44.asServiceRole.entities.Booking.update(booking.id, { status, ...extra }).catch(() => {});
    };

    if (action === 'start_trip') {
      if (!isWorker && !isAdmin) return Response.json({ error: 'Only the assigned worker can update this' }, { status: 403 });
      const updated = await base44.asServiceRole.entities.Job.update(job.id, { status: 'on_the_way' });
      await syncBooking('on_the_way');
      await notify(base44, job.customer_id, 'on_the_way', 'Worker on the way', `${job.assigned_worker_name || 'Your worker'} is on the way to "${job.title}".`, `/jobs/${job.id}`);
      return Response.json({ ok: true, job: updated });
    }

    if (action === 'start') {
      if (!isWorker && !isAdmin) return Response.json({ error: 'Only the assigned worker can update this' }, { status: 403 });
      const updated = await base44.asServiceRole.entities.Job.update(job.id, { status: 'in_progress' });
      await syncBooking('in_progress');
      await notify(base44, job.customer_id, 'in_progress', 'Work started', `Work has started on "${job.title}".`, `/jobs/${job.id}`);
      return Response.json({ ok: true, job: updated });
    }

    if (action === 'complete') {
      if (!isWorker && !isAdmin) return Response.json({ error: 'Only the assigned worker can update this' }, { status: 403 });
      const updated = await base44.asServiceRole.entities.Job.update(job.id, {
        status: 'awaiting_approval',
        completed_at: new Date().toISOString(),
        completion_notes: body.notes || '',
        completion_photos: Array.isArray(body.photos) ? body.photos : [],
      });
      await syncBooking('completed');
      await notify(base44, job.customer_id, 'awaiting_approval', 'Completion approval needed', `${job.assigned_worker_name || 'Your worker'} marked "${job.title}" complete. Please review and approve.`, `/jobs/${job.id}`);
      return Response.json({ ok: true, job: updated });
    }

    if (action === 'approve') {
      if (!isCustomer && !isAdmin) return Response.json({ error: 'Only the customer can approve completion' }, { status: 403 });
      const updated = await base44.asServiceRole.entities.Job.update(job.id, {
        status: 'completed',
        customer_approved: true,
        completed_at: job.completed_at || new Date().toISOString(),
      });
      const workerProfile = await base44.asServiceRole.entities.WorkerProfile.get(job.assigned_worker_id).catch(() => null);
      if (workerProfile) {
        await base44.asServiceRole.entities.WorkerProfile.update(workerProfile.id, {
          completed_jobs: (Number(workerProfile.completed_jobs) || 0) + 1,
        }).catch(() => {});
      }
      await notify(base44, job.assigned_worker_id, 'completion_approved', 'Completion approved', `The customer approved "${job.title}". Your earnings are recorded on the job.`, `/jobs/${job.id}`);
      return Response.json({ ok: true, job: updated });
    }

    if (action === 'cancel') {
      if (!body.reason) return Response.json({ error: 'A cancellation reason is required' }, { status: 400 });
      if (job.status === 'cancelled') return Response.json({ error: 'This job is already cancelled' }, { status: 409 });
      if (job.status === 'paid') return Response.json({ error: 'A paid job must be handled through a dispute or refund' }, { status: 409 });

      const settings = await getSettings(base44);
      const terms = await cancellationTerms(base44, job, settings);
      const payments = arr(await base44.asServiceRole.entities.Payment.filter({ job_id: job.id, status: 'succeeded' }));
      const paidAmount = payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
      const paidPayment = payments[0] || null;

      // A fee is only charged when the recorded state law permits it and the
      // customer cancelled inside the notice window. Workers never charge the customer.
      const feeApplies = isCustomer && paidAmount > 0 && terms.feePermitted && terms.insideWindow;
      const fee = feeApplies ? Math.round(paidAmount * (terms.feePercent / 100) * 100) / 100 : 0;
      const refundAmount = Math.max(0, Math.round((paidAmount - fee) * 100) / 100);
      const policyNote = `${terms.reason} Notice window: ${terms.windowHours}h. Cancellation fee: $${fee.toFixed(2)}. Refund: $${refundAmount.toFixed(2)}.`;

      const updated = await base44.asServiceRole.entities.Job.update(job.id, {
        status: 'cancelled',
        cancellation_reason: body.reason,
        cancelled_by: user.email,
        cancelled_at: new Date().toISOString(),
        cancellation_policy: policyNote,
        cancellation_fee: fee,
        refund_amount: refundAmount,
      });
      await syncBooking('cancelled', { cancellation_reason: body.reason, cancelled_by: user.email });

      if (refundAmount > 0 && paidPayment) {
        await base44.asServiceRole.entities.Refund.create({
          payment_id: paidPayment.id,
          job_id: job.id,
          amount: refundAmount,
          reason: `${body.reason} — cancellation refund requested by ${user.email}`,
          status: 'requested',
          processed_by: '',
        });
      }

      await notify(base44, job.customer_id, 'job_cancelled', 'Job cancelled', `"${job.title}" was cancelled: ${body.reason}. ${policyNote}`, `/jobs/${job.id}`, job.customer_email);
      await notify(base44, job.assigned_worker_id, 'job_cancelled', 'Job cancelled', `"${job.title}" was cancelled: ${body.reason}. ${policyNote}`, `/jobs/${job.id}`, job.assigned_worker_email);
      await audit(base44, user, 'cancel_job', 'Job', job.id, policyNote);
      return Response.json({ ok: true, job: updated, cancellation: { fee, refund: refundAmount, policy: policyNote } });
    }

    if (action === 'dispute') {
      if (!body.reason) return Response.json({ error: 'A dispute reason is required' }, { status: 400 });
      const other = isCustomer ? job.assigned_worker_id : job.customer_id;
      const dispute = await base44.asServiceRole.entities.Dispute.create({
        job_id: job.id,
        job_title: job.title,
        raised_by_id: user.id,
        raised_by_name: user.full_name || user.email,
        raised_by_role: isCustomer ? 'customer' : 'worker',
        against_id: other || '',
        reason: body.reason,
        details: body.details || '',
        status: 'open',
      });
      const updated = await base44.asServiceRole.entities.Job.update(job.id, { status: 'disputed', payment_status: 'disputed' });
      await syncBooking('disputed');
      await notify(base44, other, 'dispute_opened', 'Dispute opened', `A dispute was opened on "${job.title}". GIG support will review it.`, `/jobs/${job.id}`);
      return Response.json({ ok: true, dispute, job: updated });
    }

    if (action === 'review') {
      const rating = Number(body.rating);
      if (!rating || rating < 1 || rating > 5) return Response.json({ error: 'Rating must be between 1 and 5' }, { status: 400 });
      if (!['completed', 'paid'].includes(job.status)) return Response.json({ error: 'You can review after the job is completed' }, { status: 409 });
      if (!isCustomer && !isWorker) return Response.json({ error: 'Only job participants can review' }, { status: 403 });

      const existing = await base44.asServiceRole.entities.Review.filter({ job_id: job.id, reviewer_id: user.id });
      if ((Array.isArray(existing) ? existing : (existing?.items || [])).length) {
        return Response.json({ error: 'You already reviewed this job' }, { status: 409 });
      }
      const revieweeId = isCustomer ? job.assigned_worker_id : job.customer_id;
      const review = await base44.asServiceRole.entities.Review.create({
        job_id: job.id,
        job_title: job.title,
        reviewer_id: user.id,
        reviewer_name: user.full_name || user.email,
        reviewer_role: isCustomer ? 'customer' : 'worker',
        reviewee_id: revieweeId,
        reviewee_name: isCustomer ? (job.assigned_worker_name || 'Worker') : (job.customer_name || 'Customer'),
        rating,
        comment: body.comment || '',
        hidden: false,
        flagged: false,
      });

      if (isCustomer && job.assigned_worker_id) {
        const all = await base44.asServiceRole.entities.Review.filter({ reviewee_id: job.assigned_worker_id, reviewer_role: 'customer' });
        const list = Array.isArray(all) ? all : (all?.items || []);
        const avg = list.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / (list.length || 1);
        const worker = await base44.asServiceRole.entities.WorkerProfile.get(job.assigned_worker_id).catch(() => null);
        if (worker) {
          await base44.asServiceRole.entities.WorkerProfile.update(worker.id, {
            rating: Math.round(avg * 10) / 10,
            review_count: list.length,
          }).catch(() => {});
        }
      }
      return Response.json({ ok: true, review });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}