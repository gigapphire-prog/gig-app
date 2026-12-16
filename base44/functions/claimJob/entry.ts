import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import {
  notify, getWorkerForUser, tradeRequiresLicense, hasApprovedCredential,
  ensureConversation, buildBooking, getSettings, commissionFor,
  findBookingConflict, bookingWindow, recordAgreement,
} from '../../shared/gig.ts';
import { gateJobForWorker, complianceSnapshot } from '../../shared/compliance.ts';
import { bookability } from '../../shared/reliability.ts';
import { serviceClassFor, requiresMembership, membershipCheck, commissionRateForClass } from '../../shared/pricing.ts';
import { activeMilestoneReward } from '../../shared/milestones.ts';

const OPEN_STATUSES = ['posted', 'applications_received'];
const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const action = body.action;
    const jobId = body.job_id;
    if (!action || !jobId) return Response.json({ error: 'action and job_id are required' }, { status: 400 });

    const job = await base44.asServiceRole.entities.Job.get(jobId).catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    if (!job) return Response.json({ error: 'Job not found' }, { status: 404 });

    // General labor is free; licensed and restricted work needs that worker's own membership.
    const serviceClass = await serviceClassFor(base44, job.trade);
    const workerMembershipGate = async (workerUserId) => {
      if (!requiresMembership(serviceClass)) return null;
      const check = await membershipCheck(base44, workerUserId, 'worker', await getSettings(base44));
      return check.allowed ? null : check.message;
    };

    // The customer hiring licensed work needs their own membership.
    const customerMembershipGate = async () => {
      if (!requiresMembership(serviceClass)) return null;
      const check = await membershipCheck(base44, job.customer_id, 'customer', await getSettings(base44));
      return check.allowed ? null : check.message;
    };

    if (action === 'select') {
      if (job.customer_id !== user.id && user.role !== 'admin') {
        return Response.json({ error: 'Only the job owner can select a worker' }, { status: 403 });
      }
      if (job.assigned_worker_id) return Response.json({ error: 'This job already has a worker' }, { status: 409 });
      if (!body.application_id) return Response.json({ error: 'application_id is required' }, { status: 400 });

      if (user.role !== 'admin') {
        const customerDenied = await customerMembershipGate();
        if (customerDenied) return Response.json({ error: customerDenied, membership_required: true }, { status: 403 });
      }

      const application = await base44.asServiceRole.entities.JobApplication.get(body.application_id)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!application || application.job_id !== job.id) {
        return Response.json({ error: 'Application not found for this job' }, { status: 404 });
      }

      const worker = await base44.asServiceRole.entities.WorkerProfile.get(application.worker_id)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!worker) return Response.json({ error: 'Worker profile not found' }, { status: 404 });
      if (worker.verification_status !== 'approved') {
        return Response.json({ error: 'This worker is not verified and cannot be assigned' }, { status: 409 });
      }
      if (await tradeRequiresLicense(base44, job.trade)) {
        const licensed = await hasApprovedCredential(base44, worker.id, job.trade);
        if (!licensed) return Response.json({ error: 'This worker does not hold an approved credential for the required trade' }, { status: 409 });
      }

      const reliabilityGate = await bookability(base44, worker.user_id);
      if (!reliabilityGate.ok) return Response.json({ error: reliabilityGate.error }, { status: 409 });

      const membershipDenied = await workerMembershipGate(worker.user_id);
      if (membershipDenied) return Response.json({ error: membershipDenied, membership_required: true }, { status: 403 });

      const gate = await gateJobForWorker(base44, job, worker);
      if (!gate.ok) return Response.json({ error: gate.error, compliance: gate.compliance }, { status: 409 });

      const settings = await getSettings(base44);
      const amount = Number(application.quote || job.budget || 0);
      const workerReward = await activeMilestoneReward(base44, worker.user_id);
      const rate = commissionRateForClass(settings, serviceClass, Boolean(workerReward));
      const split = commissionFor(amount, rate);
      const scheduledStart = job.scheduled_start || (job.preferred_date ? `${job.preferred_date}T${job.preferred_time || '09:00'}:00` : new Date().toISOString());
      const window = bookingWindow(job, scheduledStart);
      const conflict = await findBookingConflict(base44, worker.user_id, window.start, window.end, job.id);
      if (conflict) {
        return Response.json({ error: `This worker is already booked for "${conflict.job_title}" at that time` }, { status: 409 });
      }

      const updated = await base44.asServiceRole.entities.Job.update(job.id, {
        assigned_worker_id: worker.user_id,
        assigned_worker_email: worker.email,
        assigned_worker_name: worker.full_name,
        assigned_worker_photo: worker.photo_url || '',
        quoted_amount: amount,
        commission_rate: rate,
        commission_amount: split.commission,
        worker_earnings: split.earnings,
        status: 'booking_confirmed',
        scheduled_start: scheduledStart,
        compliance_status: 'cleared',
        compliance_snapshot: complianceSnapshot(gate.compliance),
        compliance_checked_at: new Date().toISOString(),
      });

      await base44.asServiceRole.entities.JobApplication.update(application.id, { status: 'accepted' });
      const others = await base44.asServiceRole.entities.JobApplication.filter({ job_id: job.id });
      const otherList = Array.isArray(others) ? others : (others?.items || []);
      await Promise.all(otherList.filter((a) => a.id !== application.id && a.status === 'pending')
        .map((a) => base44.asServiceRole.entities.JobApplication.update(a.id, { status: 'declined' }).catch(() => {})));

      const existingBookings = await base44.asServiceRole.entities.Booking.filter({ job_id: job.id });
      const bookingList = Array.isArray(existingBookings) ? existingBookings : (existingBookings?.items || []);
      if (!bookingList.length) {
        await base44.asServiceRole.entities.Booking.create(buildBooking({ ...job, scheduled_start: updated.scheduled_start }, worker.user_id, worker.email));
      }
      await ensureConversation(base44, { ...job, ...updated }, worker);
      await notify(base44, job.customer_id, 'worker_selected', 'Worker selected', `${worker.full_name} has been assigned to "${job.title}".`, `/jobs/${job.id}`);
      await notify(base44, worker.user_id, 'application_accepted', 'Application accepted', `You were selected for "${job.title}".`, `/jobs/${job.id}`);
      return Response.json({ ok: true, job: updated });
    }

    if (action === 'book') {
      if (job.customer_id !== user.id && user.role !== 'admin') {
        return Response.json({ error: 'Only the job owner can book a worker' }, { status: 403 });
      }
      if (job.assigned_worker_id) return Response.json({ error: 'This job already has a worker' }, { status: 409 });
      if (!body.worker_id) return Response.json({ error: 'worker_id is required' }, { status: 400 });

      if (user.role !== 'admin') {
        const customerDenied = await customerMembershipGate();
        if (customerDenied) return Response.json({ error: customerDenied, membership_required: true }, { status: 403 });
      }

      const worker = await base44.asServiceRole.entities.WorkerProfile.get(body.worker_id)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!worker) return Response.json({ error: 'Worker not found' }, { status: 404 });
      if (worker.verification_status !== 'approved' || worker.account_status === 'suspended') {
        return Response.json({ error: 'This worker is not available for booking' }, { status: 409 });
      }
      if (await tradeRequiresLicense(base44, job.trade)) {
        const licensed = await hasApprovedCredential(base44, worker.id, job.trade);
        if (!licensed) return Response.json({ error: 'This worker does not hold an approved credential for this trade' }, { status: 409 });
      }

      const membershipDenied = await workerMembershipGate(worker.user_id);
      if (membershipDenied) return Response.json({ error: membershipDenied, membership_required: true }, { status: 403 });

      const gate = await gateJobForWorker(base44, job, worker);
      if (!gate.ok) return Response.json({ error: gate.error, compliance: gate.compliance }, { status: 409 });

      const settings = await getSettings(base44);
      const amount = Number(job.budget || 0);
      const workerReward = await activeMilestoneReward(base44, worker.user_id);
      const rate = commissionRateForClass(settings, serviceClass, Boolean(workerReward));
      const split = commissionFor(amount, rate);
      const scheduledStart = job.scheduled_start || (job.preferred_date ? `${job.preferred_date}T${job.preferred_time || '09:00'}:00` : new Date().toISOString());
      const window = bookingWindow(job, scheduledStart);
      const conflict = await findBookingConflict(base44, worker.user_id, window.start, window.end, job.id);
      if (conflict) {
        return Response.json({ error: `This worker is already booked for "${conflict.job_title}" at that time` }, { status: 409 });
      }
      const updated = await base44.asServiceRole.entities.Job.update(job.id, {
        assigned_worker_id: worker.user_id,
        assigned_worker_email: worker.email,
        assigned_worker_name: worker.full_name,
        assigned_worker_photo: worker.photo_url || '',
        quoted_amount: amount,
        commission_rate: rate,
        commission_amount: split.commission,
        worker_earnings: split.earnings,
        status: 'booking_confirmed',
        booking_mode: 'direct',
        scheduled_start: scheduledStart,
        compliance_status: 'cleared',
        compliance_snapshot: complianceSnapshot(gate.compliance),
        compliance_checked_at: new Date().toISOString(),
      });
      const existingBookings = await base44.asServiceRole.entities.Booking.filter({ job_id: job.id });
      const bookingList = Array.isArray(existingBookings) ? existingBookings : (existingBookings?.items || []);
      if (!bookingList.length) {
        await base44.asServiceRole.entities.Booking.create(buildBooking({ ...job, scheduled_start: scheduledStart }, worker.user_id, worker.email));
      }
      await ensureConversation(base44, { ...job, ...updated }, worker);
      await notify(base44, worker.user_id, 'booking_confirmed', 'New booking', `${job.customer_name || 'A customer'} booked you for "${job.title}".`, `/jobs/${job.id}`);
      await notify(base44, job.customer_id, 'booking_confirmed', 'Booking confirmed', `${worker.full_name} is booked for "${job.title}".`, `/jobs/${job.id}`);
      return Response.json({ ok: true, job: updated });
    }

    // Worker-side actions
    const worker = await getWorkerForUser(base44, user);
    if (!worker) return Response.json({ error: 'Create a worker profile first' }, { status: 403 });
    if (worker.account_status === 'suspended') return Response.json({ error: 'Your worker account is suspended' }, { status: 403 });
    if (worker.verification_status !== 'approved') {
      return Response.json({ error: 'Your verification must be approved before you can take jobs' }, { status: 403 });
    }
    const membershipDenied = await workerMembershipGate(user.id);
    if (membershipDenied) return Response.json({ error: membershipDenied, membership_required: true }, { status: 403 });
    const platformSettings = await getSettings(base44);
    if (platformSettings.subscription_required && !['active', 'promo', 'trialing'].includes(worker.subscription_status)) {
      return Response.json({ error: 'An active GIG worker subscription is required to take jobs right now' }, { status: 403 });
    }

    const workerAgreements = arr(await base44.asServiceRole.entities.AgreementAcceptance.filter({ user_id: user.id, agreement_type: 'worker_terms' }));
    if (!workerAgreements.length) {
      return Response.json({
        error: 'Review and accept the GIG worker terms and cancellation policy before taking jobs',
        needs_agreement: true,
      }, { status: 409 });
    }
    if (job.assigned_worker_id) return Response.json({ error: 'This job has already been claimed' }, { status: 409 });

    // State + trade compliance gate: no work in unapproved states or trades.
    const jobGate = await gateJobForWorker(base44, job, worker);
    if (!jobGate.ok) return Response.json({ error: jobGate.error, compliance: jobGate.compliance }, { status: 403 });

    if (action === 'apply') {
      if (!OPEN_STATUSES.includes(job.status)) return Response.json({ error: 'This job is no longer accepting applications' }, { status: 409 });
      const existing = await base44.asServiceRole.entities.JobApplication.filter({ job_id: job.id, worker_id: worker.id });
      const existingList = Array.isArray(existing) ? existing : (existing?.items || []);
      if (existingList.length) return Response.json({ error: 'You already applied to this job' }, { status: 409 });

      const application = await base44.asServiceRole.entities.JobApplication.create({
        job_id: job.id,
        job_title: job.title,
        customer_id: job.customer_id,
        worker_id: worker.id,
        worker_email: worker.email,
        worker_name: worker.full_name,
        worker_photo: worker.photo_url || '',
        worker_rating: worker.rating || 0,
        message: body.message || '',
        quote: Number(body.quote || job.budget || 0),
        status: 'pending',
      });
      await base44.asServiceRole.entities.Job.update(job.id, { status: 'applications_received' });
      await notify(base44, job.customer_id, 'application_received', 'New application', `${worker.full_name} applied to "${job.title}".`, `/jobs/${job.id}`);
      return Response.json({ ok: true, application });
    }

    if (action === 'accept') {
      if (!OPEN_STATUSES.includes(job.status)) return Response.json({ error: 'This job is no longer available' }, { status: 409 });
      if (!worker.accepts_same_day && job.urgency === 'same_day') {
        return Response.json({ error: 'You have same-day work turned off' }, { status: 409 });
      }
      if (await tradeRequiresLicense(base44, job.trade)) {
        const licensed = await hasApprovedCredential(base44, worker.id, job.trade);
        if (!licensed) return Response.json({ error: 'This job requires an approved credential for ' + job.trade }, { status: 403 });
      }

      const settings = await getSettings(base44);
      const amount = Number(job.budget || 0);
      const workerReward = await activeMilestoneReward(base44, worker.user_id);
      const rate = commissionRateForClass(settings, serviceClass, Boolean(workerReward));
      const split = commissionFor(amount, rate);
      const scheduledStart = job.scheduled_start || (job.preferred_date ? `${job.preferred_date}T${job.preferred_time || '09:00'}:00` : new Date().toISOString());
      const window = bookingWindow(job, scheduledStart);
      const conflict = await findBookingConflict(base44, worker.user_id, window.start, window.end, job.id);
      if (conflict) {
        return Response.json({ error: `You are already booked for "${conflict.job_title}" at that time` }, { status: 409 });
      }

      // Claim guard: only one worker can move the job out of an open status.
      await base44.asServiceRole.entities.Job.updateMany(
        { id: job.id, status: { $in: OPEN_STATUSES } },
        { $set: {
          assigned_worker_id: worker.user_id,
          assigned_worker_email: worker.email,
          assigned_worker_name: worker.full_name,
          assigned_worker_photo: worker.photo_url || '',
          quoted_amount: amount,
          commission_rate: rate,
          commission_amount: split.commission,
          worker_earnings: split.earnings,
          status: 'booking_confirmed',
          scheduled_start: scheduledStart,
          compliance_status: 'cleared',
          compliance_snapshot: complianceSnapshot(jobGate.compliance),
          compliance_checked_at: new Date().toISOString(),
        } },
      );
      const check = await base44.asServiceRole.entities.Job.get(job.id);
      if (check.assigned_worker_id !== worker.user_id) {
        return Response.json({ error: 'Another worker just claimed this job' }, { status: 409 });
      }

      const existingBookings = await base44.asServiceRole.entities.Booking.filter({ job_id: job.id });
      const bookingList = Array.isArray(existingBookings) ? existingBookings : (existingBookings?.items || []);
      if (!bookingList.length) {
        await base44.asServiceRole.entities.Booking.create(buildBooking({ ...job, scheduled_start: scheduledStart }, worker.user_id, worker.email));
      }
      await ensureConversation(base44, { ...job, ...check }, worker);
      await recordAgreement(base44, { user, role: 'worker', type: 'worker_terms', job: { ...job, ...check }, policySnapshot: check.compliance_snapshot });
      await recordAgreement(base44, { user, role: 'worker', type: 'cancellation_policy', job: { ...job, ...check }, policySnapshot: check.compliance_snapshot });
      await notify(base44, job.customer_id, 'booking_confirmed', 'Booking confirmed', `${worker.full_name} accepted "${job.title}".`, `/jobs/${job.id}`, job.customer_email);
      await notify(base44, worker.user_id, 'booking_confirmed', 'Job claimed', `You claimed "${job.title}".`, `/jobs/${job.id}`);
      return Response.json({ ok: true, job: check });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}