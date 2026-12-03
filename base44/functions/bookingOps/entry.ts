import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { notify, getSettings } from '../../shared/gig.ts';
import { getStateProfile, getTradeRule } from '../../shared/compliance.ts';
import { bookability } from '../../shared/reliability.ts';
import { accessFor, currentSubscription } from '../../shared/subscriptions.ts';
import {
  cancellationMoney,
  cancellationTier,
  depositQuote,
  feePermittedFor,
  recordPenalty,
  succeededPayments,
  sumAmounts,
} from '../../shared/payments.ts';
import {
  HOLD_MINUTES,
  availableSlots,
  bookingRef,
  combineLocal,
  endOf,
  expireStaleHolds,
  findBookingConflict,
  promotePaidBookings,
} from '../../shared/booking.ts';

const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));

const STATUS_LABEL = {
  awaiting_worker_acceptance: 'awaiting the worker',
  accepted: 'accepted, payment pending',
  confirmed: 'confirmed',
  reschedule_requested: 'reschedule requested',
};

function fmt(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const action = body.action;
    const settings = await getSettings(base44);
    const isAdmin = user.role === 'admin';

    const workerProfileFor = async (userId) => arr(await base44.asServiceRole.entities.WorkerProfile.filter({ user_id: userId }))[0] || null;

    if (action === 'slots') {
      await expireStaleHolds(base44);
      const workerProfile = await workerProfileFor(body.worker_id);
      if (!workerProfile) return Response.json({ error: 'Worker not found' }, { status: 404 });
      const slots = await availableSlots(base44, {
        workerProfileId: workerProfile.id,
        workerUserId: body.worker_id,
        dateISO: body.date,
        durationHours: body.duration_hours || 2,
        leadHours: Number(settings.booking_lead_hours ?? 2),
      });
      return Response.json({ slots, date: body.date, worker_id: body.worker_id });
    }

    if (action === 'list') {
      await expireStaleHolds(base44);
      const filter = body.role === 'worker' ? { worker_id: user.id } : { customer_id: user.id };
      const rows = arr(await base44.asServiceRole.entities.Booking.filter(filter));
      const bookings = await promotePaidBookings(base44, rows);
      bookings.sort((a, b) => new Date(a.scheduled_start || 0) - new Date(b.scheduled_start || 0));
      return Response.json({ bookings });
    }

    if (action === 'create') {
      if (!isAdmin) {
        const access = accessFor(await currentSubscription(base44, user.id), settings);
        if (!access.allowed) {
          return Response.json({ error: 'An active trial or membership is required to book a service', access }, { status: 402 });
        }
      }

      const workerProfile = await workerProfileFor(body.worker_id);
      if (!workerProfile || workerProfile.account_status === 'suspended') {
        return Response.json({ error: 'This worker is not accepting bookings' }, { status: 400 });
      }
      if (workerProfile.verification_status !== 'approved') {
        return Response.json({ error: 'This worker is not verified for bookings yet' }, { status: 400 });
      }

      const reliabilityGate = await bookability(base44, workerProfile.user_id);
      if (!reliabilityGate.ok) return Response.json({ error: reliabilityGate.error }, { status: 409 });

      if (!isAdmin) {
        const requiredDocs = ['customer_terms', 'liability_disclosure', 'cancellation_policy', 'payment_disclosure'];
        const signed = await base44.asServiceRole.entities.AgreementAcceptance.filter({
          user_id: user.id,
          agreement_type: { $in: requiredDocs },
          signature_name: { $exists: true },
        }).catch(() => null);
        if (signed) {
          const signedTypes = new Set(arr(signed).map((a) => a.agreement_type));
          const missing = requiredDocs.filter((doc) => !signedTypes.has(doc));
          if (missing.length) {
            return Response.json({
              error: 'Review and sign the required agreements before booking a service',
              needs_agreements: true,
              missing_agreements: missing,
            }, { status: 409 });
          }
        }
      }
      if (body.worker_id === user.id) {
        return Response.json({ error: 'You cannot book yourself' }, { status: 400 });
      }

      const trade = String(body.service_category || '').trim();
      if (!trade) return Response.json({ error: 'Choose a service category' }, { status: 400 });
      if (!(workerProfile.trades || []).includes(trade)) {
        return Response.json({ error: `This worker does not offer ${trade}` }, { status: 400 });
      }

      const resolved = await getStateProfile(base44, body.state);
      const stateProfile = resolved?.profile;
      if (!stateProfile || stateProfile.operational_status !== 'approved') {
        return Response.json({ error: 'GIG is not accepting bookings in this state yet' }, { status: 403 });
      }
      const tradeRule = await getTradeRule(base44, stateProfile.state_abbr, trade);
      if (!tradeRule || tradeRule.approval_status !== 'approved') {
        return Response.json({ error: `${trade} is not yet approved in ${stateProfile.state_name}` }, { status: 403 });
      }

      const duration = Number(body.duration_hours) || 2;
      const start = combineLocal(body.date, body.start_time);
      if (!start || Number.isNaN(start.getTime())) return Response.json({ error: 'Choose a date and time' }, { status: 400 });
      const startISO = start.toISOString();
      const endISO = endOf(startISO, duration);

      const slots = await availableSlots(base44, {
        workerProfileId: workerProfile.id,
        workerUserId: workerProfile.user_id,
        dateISO: body.date,
        durationHours: duration,
        leadHours: Number(settings.booking_lead_hours ?? 2),
      });
      if (!slots.includes(startISO)) {
        return Response.json({ error: 'That time is no longer available. Pick another slot.' }, { status: 409 });
      }

      const quoted = Number(body.amount || 0) || Number(workerProfile.hourly_rate || 0) * duration || 0;
      const deposit = depositQuote(settings, quoted, stateProfile);
      const job = await base44.asServiceRole.entities.Job.create({
        customer_id: user.id,
        customer_email: user.email,
        customer_name: user.full_name || '',
        customer_phone: body.phone || '',
        title: `${trade} — ${new Date(startISO).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`,
        trade,
        description: String(body.description || '').trim() || `${trade} service request`,
        address: body.address || '',
        city: body.city || '',
        state: stateProfile.state_abbr,
        state_name: stateProfile.state_name,
        zip: body.zip || '',
        scheduled_start: startISO,
        preferred_date: body.date,
        preferred_time: String(body.start_time || '').slice(0, 5),
        duration_hours: duration,
        budget: quoted || undefined,
        quoted_amount: quoted || undefined,
        status: 'worker_selected',
        booking_mode: 'direct',
        assigned_worker_id: workerProfile.user_id,
        assigned_worker_email: workerProfile.email,
        assigned_worker_name: workerProfile.full_name,
        assigned_worker_photo: workerProfile.photo_url || '',
        payment_status: 'unpaid',
        compliance_status: 'cleared',
        compliance_checked_at: new Date().toISOString(),
      });

      const booking = await base44.asServiceRole.entities.Booking.create({
        booking_ref: bookingRef(),
        job_id: job.id,
        job_title: job.title,
        customer_id: user.id,
        customer_email: user.email,
        customer_name: user.full_name || '',
        worker_id: workerProfile.user_id,
        worker_email: workerProfile.email,
        worker_name: workerProfile.full_name,
        worker_profile_id: workerProfile.id,
        service_category: trade,
        description: job.description,
        address: body.address || '',
        city: body.city || '',
        state: stateProfile.state_abbr,
        zip: body.zip || '',
        booking_date: body.date,
        start_time: String(body.start_time || '').slice(0, 5),
        scheduled_start: startISO,
        scheduled_end: endISO,
        duration_hours: duration,
        status: 'awaiting_worker_acceptance',
        hold_expires_at: new Date(Date.now() + HOLD_MINUTES * 60 * 1000).toISOString(),
        payment_status: 'unpaid',
        deposit_status: deposit.required ? 'pending' : 'not_required',
        customer_notes: body.notes || '',
      });

      await notify(
        base44,
        workerProfile.user_id,
        'booking_request',
        'New booking request',
        `${user.full_name || user.email} requested ${trade} on ${fmt(startISO)}. Accept or decline within ${HOLD_MINUTES} minutes.`,
        '/schedule',
        workerProfile.email,
      );
      await notify(
        base44,
        user.id,
        'booking_requested',
        'Booking request sent',
        `Your ${trade} request for ${fmt(startISO)} is waiting for ${workerProfile.full_name || 'the worker'} to accept. The slot is held for ${HOLD_MINUTES} minutes.`,
        '/book',
        user.email,
      );

      return Response.json({ ok: true, booking, job_id: job.id });
    }

    const booking = body.booking_id
      ? await base44.asServiceRole.entities.Booking.get(body.booking_id).catch((e) => (e.status === 404 ? null : Promise.reject(e)))
      : null;
    if (!booking) return Response.json({ error: 'Booking not found' }, { status: 404 });

    const isCustomer = booking.customer_id === user.id;
    const isWorker = booking.worker_id === user.id;
    if (!isCustomer && !isWorker && !isAdmin) return Response.json({ error: 'Forbidden' }, { status: 403 });

    const job = booking.job_id
      ? await base44.asServiceRole.entities.Job.get(booking.job_id).catch(() => null)
      : null;

    if (action === 'accept') {
      if (!isWorker && !isAdmin) return Response.json({ error: 'Only the assigned worker can accept' }, { status: 403 });
      if (!['awaiting_worker_acceptance', 'pending', 'reschedule_requested'].includes(booking.status)) {
        return Response.json({ error: 'This request can no longer be accepted' }, { status: 409 });
      }
      if (booking.status === 'awaiting_worker_acceptance' && booking.hold_expires_at && new Date(booking.hold_expires_at).getTime() < Date.now()) {
        await base44.asServiceRole.entities.Booking.update(booking.id, { status: 'expired' });
        return Response.json({ error: 'This request expired. Ask the customer to book again.' }, { status: 409 });
      }
      if (settings.worker_deposit_enabled && Number(settings.worker_deposit_amount || 0) > 0) {
        const depositPaid = (await succeededPayments(base44, { worker_id: booking.worker_id, purchase_type: 'worker_deposit' })).length > 0;
        if (!depositPaid) {
          return Response.json({
            error: 'A worker deposit is required before you can accept bookings. Review the terms and pay it from your Earnings page.',
            requiresWorkerDeposit: true,
          }, { status: 402 });
        }
      }

      const conflict = await findBookingConflict(base44, booking.worker_id, booking.scheduled_start, booking.scheduled_end, booking.id);
      if (conflict) {
        return Response.json({ error: `You already have a booking at ${fmt(conflict.scheduled_start)}` }, { status: 409 });
      }

      const paid = job?.payment_status === 'paid';
      const updated = await base44.asServiceRole.entities.Booking.update(booking.id, {
        status: paid ? 'confirmed' : 'accepted',
        accepted_at: new Date().toISOString(),
        ...(paid ? { confirmed_at: new Date().toISOString() } : {}),
        hold_expires_at: null,
        payment_status: job?.payment_status || booking.payment_status || 'unpaid',
      });
      if (job) await base44.asServiceRole.entities.Job.update(job.id, { status: 'booking_confirmed' });

      await notify(
        base44,
        booking.customer_id,
        'booking_accepted',
        'Booking accepted',
        paid
          ? `${booking.worker_name || 'Your worker'} accepted your ${booking.service_category} booking for ${fmt(booking.scheduled_start)}. It is confirmed.`
          : `${booking.worker_name || 'Your worker'} accepted your ${booking.service_category} booking for ${fmt(booking.scheduled_start)}. Complete payment to confirm it.`,
        '/book',
        booking.customer_email,
        paid ? {
          name: 'BookingConfirmed',
          variables: {
            first_name: String(booking.customer_name || '').split(' ')[0] || 'there',
            job_title: booking.job_title || booking.service_category,
            worker_name: booking.worker_name || 'Your worker',
            when: fmt(booking.scheduled_start),
            address: [booking.address, booking.city, booking.state].filter(Boolean).join(', '),
          },
        } : undefined,
      );
      return Response.json({ ok: true, booking: updated });
    }

    if (action === 'decline') {
      if (!isWorker && !isAdmin) return Response.json({ error: 'Only the assigned worker can decline' }, { status: 403 });
      if (!['awaiting_worker_acceptance', 'pending', 'reschedule_requested'].includes(booking.status)) {
        return Response.json({ error: 'This request can no longer be declined' }, { status: 409 });
      }
      const updated = await base44.asServiceRole.entities.Booking.update(booking.id, {
        status: 'declined',
        hold_expires_at: null,
        worker_notes: body.reason || '',
      });
      if (job) {
        await base44.asServiceRole.entities.Job.update(job.id, {
          status: 'posted',
          assigned_worker_id: '',
          assigned_worker_email: '',
          assigned_worker_name: '',
        });
      }
      await notify(
        base44,
        booking.customer_id,
        'booking_declined',
        'Booking declined',
        `${booking.worker_name || 'The worker'} could not take your ${booking.service_category} booking on ${fmt(booking.scheduled_start)}${body.reason ? `: ${body.reason}` : '.'} You can pick another worker.`,
        '/book',
        booking.customer_email,
      );
      return Response.json({ ok: true, booking: updated });
    }

    if (action === 'cancel') {
      if (!['awaiting_worker_acceptance', 'pending', 'accepted', 'confirmed', 'reschedule_requested', 'rescheduled'].includes(booking.status)) {
        return Response.json({ error: 'This booking cannot be cancelled' }, { status: 409 });
      }
      if (job?.payment_status === 'paid') {
        // Paid bookings must go through the job cancellation flow so the policy fee and refund are applied.
        return Response.json({
          requiresJobFlow: true,
          job_id: job.id,
          error: 'This booking is paid. Cancel it from the job page so the cancellation policy, fee and refund are applied.',
        }, { status: 409 });
      }
      // The tier sets the fee, the state record decides whether a fee may be charged at all.
      const resolvedState = await getStateProfile(base44, booking.state);
      const stage = booking.status === 'in_progress' ? 'after_start' : booking.status === 'on_the_way' ? 'after_arrival' : '';
      const tier = cancellationTier(settings, booking.scheduled_start, { stage });
      const deposits = await succeededPayments(base44, { booking_id: booking.id, purchase_type: 'deposit' });
      const paidDeposit = sumAmounts(deposits);
      const feeAllowed = isCustomer && feePermittedFor(resolvedState?.profile);
      const money = cancellationMoney(paidDeposit, feeAllowed ? tier.fee_percent : 0);

      if (isCustomer && money.fee > 0) {
        await recordPenalty(base44, {
          user_id: booking.customer_id,
          user_email: booking.customer_email,
          user_role: 'customer',
          booking_id: booking.id,
          job_id: booking.job_id || '',
          job_title: booking.job_title || '',
          penalty_type: 'cancellation_fee',
          amount: money.fee,
          points: 0,
          reason: `Customer cancelled ${tier.label.toLowerCase()}: ${body.reason || 'no reason given'}`,
          tier_label: tier.label,
          status: 'charged',
          state: booking.state || '',
          legal_basis: `State cancellation fee policy: ${resolvedState?.profile?.cancellation_fee_policy || 'not reviewed'}`,
          recorded_by: user.email,
        });
      }
      if (isWorker) {
        await recordPenalty(base44, {
          user_id: booking.worker_id,
          user_email: booking.worker_email,
          user_role: 'worker',
          booking_id: booking.id,
          job_id: booking.job_id || '',
          job_title: booking.job_title || '',
          penalty_type: 'reliability_points',
          points: Number(settings.worker_cancel_penalty_points ?? 1),
          amount: 0,
          reason: body.reason || 'Worker cancelled an accepted booking',
          tier_label: tier.label,
          status: 'recorded',
          state: booking.state || '',
          recorded_by: user.email,
        });
      }

      const status = isWorker ? 'cancelled_by_worker' : 'cancelled_by_customer';
      const updated = await base44.asServiceRole.entities.Booking.update(booking.id, {
        status,
        cancelled_by: isWorker ? 'worker' : 'customer',
        cancelled_at: new Date().toISOString(),
        cancellation_reason: body.reason || '',
        hold_expires_at: null,
      });
      if (job) {
        await base44.asServiceRole.entities.Job.update(job.id, {
          status: 'cancelled',
          cancelled_by: user.email,
          cancelled_at: new Date().toISOString(),
          cancellation_reason: body.reason || '',
        });
      }
      if (money.refund > 0 && deposits.length) {
        await base44.asServiceRole.entities.Refund.create({
          payment_id: deposits[0].id,
          job_id: booking.job_id || '',
          job_title: booking.job_title || '',
          booking_id: booking.id,
          customer_id: booking.customer_id || '',
          customer_email: booking.customer_email || '',
          worker_id: booking.worker_id || '',
          amount: money.refund,
          reason: `Cancellation refund (${tier.label}): ${body.reason || 'no reason given'}`,
          refund_type: 'deposit',
          status: 'requested',
          requested_by: user.email,
          admin_approved: false,
        });
      }

      const otherId = isWorker ? booking.customer_id : booking.worker_id;
      const otherEmail = isWorker ? booking.customer_email : booking.worker_email;
      await notify(
        base44,
        otherId,
        'booking_cancelled',
        'Booking cancelled',
        `${isWorker ? 'The worker' : 'The customer'} cancelled the ${booking.service_category} booking for ${fmt(booking.scheduled_start)}. No payment was taken.`,
        isWorker ? '/book' : '/schedule',
        otherEmail,
      );
      return Response.json({
        ok: true,
        booking: updated,
        cancellation: { tier: tier.label, fee_percent: tier.fee_percent, fee: money.fee, refund: money.refund },
      });
    }

    if (action === 'request_reschedule') {
      const requestedStart = combineLocal(body.date, body.start_time);
      if (!requestedStart || Number.isNaN(requestedStart.getTime())) {
        return Response.json({ error: 'Choose a new date and time' }, { status: 400 });
      }
      const duration = Number(booking.duration_hours) || 2;
      const requestedEnd = endOf(requestedStart.toISOString(), duration);
      const conflict = await findBookingConflict(base44, booking.worker_id, requestedStart.toISOString(), requestedEnd, booking.id);
      if (conflict) return Response.json({ error: 'The worker is already booked at that time' }, { status: 409 });

      const history = Array.isArray(booking.reschedule_history) ? booking.reschedule_history : [];
      const updated = await base44.asServiceRole.entities.Booking.update(booking.id, {
        status: 'reschedule_requested',
        requested_start: requestedStart.toISOString(),
        requested_end: requestedEnd,
        requested_by: isWorker ? 'worker' : 'customer',
        reschedule_history: [...history, {
          requested_at: new Date().toISOString(),
          requested_by: isWorker ? 'worker' : 'customer',
          from_start: booking.scheduled_start,
          to_start: requestedStart.toISOString(),
          reason: body.reason || '',
          status: 'pending',
        }],
      });
      const otherId = isWorker ? booking.customer_id : booking.worker_id;
      const otherEmail = isWorker ? booking.customer_email : booking.worker_email;
      await notify(
        base44,
        otherId,
        'booking_reschedule_requested',
        'Reschedule requested',
        `${isWorker ? 'The worker' : 'The customer'} asked to move the ${booking.service_category} booking from ${fmt(booking.scheduled_start)} to ${fmt(requestedStart.toISOString())}.`,
        isWorker ? '/book' : '/schedule',
        otherEmail,
      );
      return Response.json({ ok: true, booking: updated });
    }

    if (action === 'respond_reschedule') {
      if (booking.status !== 'reschedule_requested') {
        return Response.json({ error: 'There is no reschedule request on this booking' }, { status: 409 });
      }
      const history = Array.isArray(booking.reschedule_history) ? booking.reschedule_history : [];
      const lastIndex = history.length - 1;
      const approved = body.approve === true;

      if (!approved) {
        const next = history.map((h, i) => (i === lastIndex ? { ...h, status: 'declined', responded_at: new Date().toISOString() } : h));
        const updated = await base44.asServiceRole.entities.Booking.update(booking.id, {
          status: booking.payment_status === 'paid' ? 'confirmed' : 'accepted',
          requested_start: null,
          requested_end: null,
          requested_by: '',
          reschedule_history: next,
        });
        const otherId = booking.requested_by === 'worker' ? booking.customer_id : booking.worker_id;
        await notify(base44, otherId, 'booking_reschedule_declined', 'Reschedule declined',
          `The ${booking.service_category} booking stays at ${fmt(booking.scheduled_start)}.`, '/book');
        return Response.json({ ok: true, booking: updated });
      }

      const conflict = await findBookingConflict(base44, booking.worker_id, booking.requested_start, booking.requested_end, booking.id);
      if (conflict) return Response.json({ error: 'That new time is no longer free' }, { status: 409 });

      const next = history.map((h, i) => (i === lastIndex ? { ...h, status: 'approved', responded_at: new Date().toISOString() } : h));
      const updated = await base44.asServiceRole.entities.Booking.update(booking.id, {
        status: 'confirmed',
        scheduled_start: booking.requested_start,
        scheduled_end: booking.requested_end,
        booking_date: booking.requested_start.slice(0, 10),
        start_time: booking.requested_start.slice(11, 16),
        requested_start: null,
        requested_end: null,
        requested_by: '',
        reschedule_history: next,
      });
      if (job) {
        await base44.asServiceRole.entities.Job.update(job.id, {
          scheduled_start: booking.requested_start,
          preferred_date: booking.requested_start.slice(0, 10),
        });
      }
      const otherId = booking.requested_by === 'worker' ? booking.customer_id : booking.worker_id;
      await notify(base44, otherId, 'booking_rescheduled', 'Booking rescheduled',
        `The ${booking.service_category} booking moved to ${fmt(booking.requested_start)}.`, '/book');
      return Response.json({ ok: true, booking: updated });
    }

    if (action === 'start' || action === 'complete') {
      if (!isWorker && !isAdmin) return Response.json({ error: 'Only the worker can update progress' }, { status: 403 });
      if (!['confirmed', 'accepted', 'on_the_way', 'in_progress', 'rescheduled'].includes(booking.status)) {
        return Response.json({ error: 'This booking is not in progress' }, { status: 409 });
      }
      const status = action === 'start' ? 'in_progress' : 'completed';
      const updated = await base44.asServiceRole.entities.Booking.update(booking.id, {
        status,
        ...(status === 'completed' ? { completed_at: new Date().toISOString() } : {}),
      });
      if (job) {
        await base44.asServiceRole.entities.Job.update(job.id, {
          status: status === 'completed' ? 'awaiting_approval' : 'in_progress',
          ...(status === 'completed' ? { completed_at: new Date().toISOString() } : {}),
        });
      }
      await notify(base44, booking.customer_id, `booking_${status}`, status === 'completed' ? 'Work completed' : 'Work started',
        `${booking.service_category} at ${booking.address || booking.city || 'your address'} is ${status === 'completed' ? 'complete' : 'in progress'}.`,
        '/book', booking.customer_email);
      return Response.json({ ok: true, booking: updated });
    }

    if (action === 'expire_holds') {
      if (!isAdmin) return Response.json({ error: 'Forbidden' }, { status: 403 });
      const expired = await expireStaleHolds(base44);
      return Response.json({ ok: true, expired });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    console.error('bookingOps failed', error?.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}