import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { notify, notifyAdmins, getSettings, audit } from '../../shared/gig.ts';
import { cancellationTerms } from '../../shared/compliance.ts';
import { grantIfEligible } from '../../shared/milestones.ts';
import { cancellationMoney, cancellationTier, recordPenalty } from '../../shared/payments.ts';
import { recordReliabilityEvent } from '../../shared/reliability.ts';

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

    if (action === 'submit_permit') {
      if (!isCustomer && !isAdmin) return Response.json({ error: 'Only the customer can submit permit details' }, { status: 403 });
      if (!job.permit_required) return Response.json({ error: 'This job does not need a permit' }, { status: 400 });
      const updated = await base44.asServiceRole.entities.Job.update(job.id, {
        permit_status: 'submitted',
        permit_number: String(body.permit_number || job.permit_number || ''),
        permit_authority: String(body.permit_authority || job.permit_authority || ''),
        permit_notes: String(body.permit_notes || job.permit_notes || ''),
      });
      await notifyAdmins(base44, 'admin_permit_submitted', 'Permit submitted', `${user.email} submitted permit details for "${job.title}".`, '/admin/jobs');
      return Response.json({ ok: true, job: updated });
    }

    if (action === 'start_trip') {
      if (!isWorker && !isAdmin) return Response.json({ error: 'Only the assigned worker can update this' }, { status: 403 });
      if (!isAdmin && job.permit_required && job.permit_status !== 'verified') {
        return Response.json({ error: 'This job needs a verified permit before work can start. GIG is reviewing it.' }, { status: 409 });
      }
      const updated = await base44.asServiceRole.entities.Job.update(job.id, { status: 'on_the_way' });
      await syncBooking('on_the_way');
      await notify(base44, job.customer_id, 'on_the_way', 'Worker on the way', `${job.assigned_worker_name || 'Your worker'} is on the way to "${job.title}".`, `/jobs/${job.id}`);
      return Response.json({ ok: true, job: updated });
    }

    if (action === 'start') {
      if (!isWorker && !isAdmin) return Response.json({ error: 'Only the assigned worker can update this' }, { status: 403 });
      if (!isAdmin && job.permit_required && job.permit_status !== 'verified') {
        return Response.json({ error: 'This job needs a verified permit before work can start. GIG is reviewing it.' }, { status: 409 });
      }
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
      // The 100th approved job unlocks the milestone reward automatically.
      await grantIfEligible(base44, job.assigned_worker_id, job.assigned_worker_email)
        .catch((err) => console.error('milestone grant failed', err?.message));

      const workerProfile = await base44.asServiceRole.entities.WorkerProfile.get(job.assigned_worker_id).catch(() => null);
      if (workerProfile) {
        await recordReliabilityEvent(base44, {
          worker_profile_id: workerProfile.id,
          event_type: 'job_completed',
          job_id: job.id,
          booking_id: booking?.id || '',
          notes: `Completed "${job.title}" and approved by the customer`,
          source: 'system',
        }).catch((err) => console.error('reliability: completion event failed', err?.message));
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

      // The cancellation tier sets the fee; the state record decides whether any fee may be charged at all.
      const stage = job.status === 'in_progress' ? 'after_start' : job.status === 'on_the_way' ? 'after_arrival' : '';
      const tier = cancellationTier(settings, job.scheduled_start, { stage });
      const feeApplies = isCustomer && paidAmount > 0 && terms.feePermitted;
      const money = cancellationMoney(paidAmount, feeApplies ? tier.fee_percent : 0);
      const fee = money.fee;
      const refundAmount = money.refund;
      const policyNote = `${terms.reason} Window: ${tier.label} (${tier.fee_percent}%). Cancellation fee: $${fee.toFixed(2)}. Refund: $${refundAmount.toFixed(2)}.`;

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

      if (fee > 0 && isCustomer) {
        await recordPenalty(base44, {
          user_id: job.customer_id,
          user_email: job.customer_email,
          user_role: 'customer',
          booking_id: booking?.id || '',
          job_id: job.id,
          job_title: job.title,
          penalty_type: 'cancellation_fee',
          amount: fee,
          points: 0,
          reason: `Customer cancelled ${tier.label.toLowerCase()}: ${body.reason}`,
          tier_label: tier.label,
          status: 'charged',
          state: job.state || '',
          legal_basis: `State cancellation fee policy: ${terms.profile?.cancellation_fee_policy || 'not reviewed'}`,
          recorded_by: user.email,
        });
      }
      if (isWorker) {
        await recordPenalty(base44, {
          user_id: job.assigned_worker_id,
          user_email: job.assigned_worker_email,
          user_role: 'worker',
          booking_id: booking?.id || '',
          job_id: job.id,
          job_title: job.title,
          penalty_type: 'reliability_points',
          points: Number(settings.worker_cancel_penalty_points ?? 1),
          amount: 0,
          reason: `Worker cancelled an accepted job: ${body.reason}`,
          tier_label: tier.label,
          status: 'recorded',
          state: job.state || '',
          recorded_by: user.email,
        });
        await recordReliabilityEvent(base44, {
          worker_id: job.assigned_worker_id,
          event_type: 'late_cancellation',
          job_id: job.id,
          booking_id: booking?.id || '',
          notes: `Worker cancelled ${tier.label.toLowerCase()}: ${body.reason}`,
          source: 'worker',
          created_by_email: user.email,
        }).catch((err) => console.error('reliability: cancellation event failed', err?.message));
      }

      if (refundAmount > 0 && paidPayment) {
        await base44.asServiceRole.entities.Refund.create({
          payment_id: paidPayment.id,
          job_id: job.id,
          job_title: job.title,
          booking_id: booking?.id || '',
          customer_id: job.customer_id || '',
          customer_email: job.customer_email || '',
          worker_id: job.assigned_worker_id || '',
          amount: refundAmount,
          reason: `${body.reason} - cancellation refund requested by ${user.email}`,
          refund_type: 'cancellation',
          status: 'requested',
          requested_by: user.email,
          admin_approved: false,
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
        complaint_type: body.complaint_type || 'work_quality',
        reason: body.reason,
        details: body.details || '',
        photos: Array.isArray(body.photos) ? body.photos : [],
        status: 'open',
      });
      const updated = await base44.asServiceRole.entities.Job.update(job.id, { status: 'disputed', payment_status: 'disputed' });
      await syncBooking('disputed');
      if (isCustomer && job.assigned_worker_id) {
        await recordReliabilityEvent(base44, {
          worker_id: job.assigned_worker_id,
          event_type: 'complaint',
          job_id: job.id,
          booking_id: booking?.id || '',
          dispute_id: dispute.id,
          notes: `Customer dispute: ${body.reason}`,
          source: 'customer',
          created_by_email: user.email,
        }).catch((err) => console.error('reliability: dispute event failed', err?.message));
        await base44.asServiceRole.entities.Dispute.update(dispute.id, { reliability_recorded: true }).catch(() => {});
      }
      await notify(base44, other, 'dispute_opened', 'Dispute opened', `A dispute was opened on "${job.title}". GIG support will review it.`, `/jobs/${job.id}`);
      await notifyAdmins(base44, 'admin_dispute_opened', 'Dispute opened', `${user.email} opened a dispute on "${job.title}".`, '/admin/disputes');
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

      if (isCustomer && job.assigned_worker_id && (rating >= 4 || rating <= 2)) {
        await recordReliabilityEvent(base44, {
          worker_id: job.assigned_worker_id,
          event_type: rating >= 4 ? 'review_positive' : 'review_negative',
          job_id: job.id,
          booking_id: booking?.id || '',
          notes: `Customer left a ${rating}-star review`,
          source: 'customer',
          created_by_email: user.email,
        }).catch((err) => console.error('reliability: review event failed', err?.message));
      }

      if (isCustomer && job.assigned_worker_id) {
        const all = await base44.asServiceRole.entities.Review.filter({ reviewee_id: job.assigned_worker_id, reviewer_role: 'customer' });
        const list = (Array.isArray(all) ? all : (all?.items || [])).filter((r) => !r.hidden);
        const avg = list.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / (list.length || 1);
        const workerRows = await base44.asServiceRole.entities.WorkerProfile.filter({ user_id: job.assigned_worker_id }).catch(() => []);
        const worker = (Array.isArray(workerRows) ? workerRows : (workerRows?.items || []))[0] || null;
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