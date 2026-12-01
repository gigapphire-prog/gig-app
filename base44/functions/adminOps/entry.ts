import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { notify, audit, getSettings } from '../../shared/gig.ts';

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const action = body.action;

    if (action === 'verify_worker') {
      const { worker_id, status, notes } = body;
      if (!worker_id || !status) return Response.json({ error: 'worker_id and status are required' }, { status: 400 });
      const worker = await base44.asServiceRole.entities.WorkerProfile.get(worker_id)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!worker) return Response.json({ error: 'Worker not found' }, { status: 404 });
      const updated = await base44.asServiceRole.entities.WorkerProfile.update(worker_id, {
        verification_status: status,
        verification_notes: notes || '',
      });
      await base44.asServiceRole.entities.VerificationRecord.create({
        worker_id,
        worker_email: worker.email,
        worker_name: worker.full_name,
        type: 'identity',
        status,
        reviewed_by: user.email,
        reviewed_date: new Date().toISOString(),
        notes: notes || '',
      });
      await notify(base44, worker.user_id, 'verification_update', 'Verification update', `Your worker verification is now ${status.replace('_', ' ')}.`, '/verification');
      await audit(base44, user, 'verify_worker', 'WorkerProfile', worker_id, `status=${status}; ${notes || ''}`);
      return Response.json({ ok: true, worker: updated });
    }

    if (action === 'verify_credential') {
      const { credential_id, status, notes } = body;
      if (!credential_id || !status) return Response.json({ error: 'credential_id and status are required' }, { status: 400 });
      const cred = await base44.asServiceRole.entities.WorkerCredential.get(credential_id)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!cred) return Response.json({ error: 'Credential not found' }, { status: 404 });
      const updated = await base44.asServiceRole.entities.WorkerCredential.update(credential_id, {
        status,
        review_notes: notes || '',
        reviewed_by: user.email,
        reviewed_date: new Date().toISOString(),
      });
      await notify(base44, cred.worker_id ? (await base44.asServiceRole.entities.WorkerProfile.get(cred.worker_id).catch(() => null))?.user_id : null,
        'verification_update', 'Credential reviewed', `Your ${cred.credential_type} for ${cred.trade} is now ${status}.`, '/verification');
      await audit(base44, user, 'verify_credential', 'WorkerCredential', credential_id, `status=${status}`);
      return Response.json({ ok: true, credential: updated });
    }

    if (action === 'set_status') {
      const { profile_type, profile_id, status, reason } = body;
      if (!profile_type || !profile_id || !status) return Response.json({ error: 'profile_type, profile_id and status are required' }, { status: 400 });
      const entity = profile_type === 'worker' ? 'WorkerProfile' : 'CustomerProfile';
      const record = await base44.asServiceRole.entities[entity].get(profile_id)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!record) return Response.json({ error: 'Profile not found' }, { status: 404 });
      const patch = { account_status: status };
      if (profile_type === 'worker') patch.suspended_reason = status === 'suspended' ? (reason || '') : '';
      const updated = await base44.asServiceRole.entities[entity].update(profile_id, patch);
      await notify(base44, record.user_id, 'account_status', 'Account update', `Your account status is now ${status}. ${reason || ''}`, '/account');
      await audit(base44, user, 'set_account_status', entity, profile_id, `status=${status}; ${reason || ''}`);
      return Response.json({ ok: true, profile: updated });
    }

    if (action === 'save_settings') {
      const settings = body.settings || {};
      const existing = await base44.asServiceRole.entities.PlatformSettings.list('-created_date', 1);
      const row = (Array.isArray(existing) ? existing : (existing?.items || []))[0];
      const saved = row
        ? await base44.asServiceRole.entities.PlatformSettings.update(row.id, settings)
        : await base44.asServiceRole.entities.PlatformSettings.create(settings);
      await audit(base44, user, 'save_settings', 'PlatformSettings', saved.id, JSON.stringify(settings).slice(0, 400));
      return Response.json({ ok: true, settings: saved });
    }

    if (action === 'resolve_dispute') {
      const { dispute_id, status, notes } = body;
      if (!dispute_id || !status) return Response.json({ error: 'dispute_id and status are required' }, { status: 400 });
      const dispute = await base44.asServiceRole.entities.Dispute.get(dispute_id)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!dispute) return Response.json({ error: 'Dispute not found' }, { status: 404 });
      const updated = await base44.asServiceRole.entities.Dispute.update(dispute_id, {
        status,
        resolution_notes: notes || '',
        resolved_by: user.email,
      });
      await notify(base44, dispute.raised_by_id, 'dispute_update', 'Dispute update', `Your dispute on "${dispute.job_title}" is now ${status.replace('_', ' ')}.`, `/jobs/${dispute.job_id}`);
      await audit(base44, user, 'resolve_dispute', 'Dispute', dispute_id, `status=${status}`);
      return Response.json({ ok: true, dispute: updated });
    }

    if (action === 'cancel_job') {
      const { job_id, reason } = body;
      if (!job_id) return Response.json({ error: 'job_id is required' }, { status: 400 });
      const job = await base44.asServiceRole.entities.Job.get(job_id)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!job) return Response.json({ error: 'Job not found' }, { status: 404 });
      const updated = await base44.asServiceRole.entities.Job.update(job_id, { status: 'cancelled', cancellation_reason: reason || 'Cancelled by GIG administrator' });
      const bookings = await base44.asServiceRole.entities.Booking.filter({ job_id });
      await Promise.all((Array.isArray(bookings) ? bookings : (bookings?.items || [])).map((b) =>
        base44.asServiceRole.entities.Booking.update(b.id, { status: 'cancelled', cancellation_reason: reason || 'Cancelled by administrator' }).catch(() => {})));
      await notify(base44, job.customer_id, 'job_cancelled', 'Job cancelled', `"${job.title}" was cancelled by GIG support.`, `/jobs/${job.id}`);
      await notify(base44, job.assigned_worker_id, 'job_cancelled', 'Job cancelled', `"${job.title}" was cancelled by GIG support.`, `/jobs/${job.id}`);
      await audit(base44, user, 'cancel_job', 'Job', job_id, reason || '');
      return Response.json({ ok: true, job: updated });
    }

    if (action === 'moderate_review') {
      const { review_id, hidden, flagged } = body;
      if (!review_id) return Response.json({ error: 'review_id is required' }, { status: 400 });
      const updated = await base44.asServiceRole.entities.Review.update(review_id, {
        ...(typeof hidden === 'boolean' ? { hidden } : {}),
        ...(typeof flagged === 'boolean' ? { flagged } : {}),
      });
      await audit(base44, user, 'moderate_review', 'Review', review_id, `hidden=${hidden}; flagged=${flagged}`);
      return Response.json({ ok: true, review: updated });
    }

    if (action === 'refund_payment') {
      const { payment_id, amount, reason } = body;
      if (!payment_id) return Response.json({ error: 'payment_id is required' }, { status: 400 });
      const payment = await base44.asServiceRole.entities.Payment.get(payment_id)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!payment) return Response.json({ error: 'Payment not found' }, { status: 404 });
      if (payment.status !== 'succeeded') return Response.json({ error: 'Only confirmed payments can be refunded' }, { status: 409 });
      if (!payment.payment_reference) return Response.json({ error: 'This payment has no provider reference to refund' }, { status: 409 });

      const refundAmount = Number(amount || payment.amount);
      const cents = Math.round(refundAmount * 100);
      if (cents <= 0 || cents > Math.round(Number(payment.amount) * 100)) {
        return Response.json({ error: 'Invalid refund amount' }, { status: 400 });
      }

      const providerRefund = await base44.asServiceRole.payments.refund({
        payment_id: payment.payment_reference,
        amount: cents,
        idempotency_key: `gig-refund-${payment.id}-${cents}`,
      });

      const record = await base44.asServiceRole.entities.Refund.create({
        payment_id: payment.id,
        job_id: payment.job_id || '',
        amount: refundAmount,
        reason: reason || 'Administrator refund',
        status: providerRefund.status === 'succeeded' ? 'processed' : 'approved',
        provider_refund_id: providerRefund.refund_id || providerRefund.id || '',
        processed_by: user.email,
      });
      await base44.asServiceRole.entities.Payment.update(payment.id, { status: 'refunded' });
      if (payment.job_id) {
        await base44.asServiceRole.entities.Job.update(payment.job_id, { payment_status: 'refunded' }).catch(() => {});
      }
      await notify(base44, payment.customer_id, 'payment_refunded', 'Refund processed', `A refund of $${refundAmount.toFixed(2)} was issued for "${payment.job_title || 'your payment'}".`, '/payments');
      await audit(base44, user, 'refund_payment', 'Payment', payment.id, `amount=${refundAmount}`);
      return Response.json({ ok: true, refund: record, status: providerRefund.status });
    }

    if (action === 'mark_payout_paid') {
      const { payout_id, note } = body;
      if (!payout_id) return Response.json({ error: 'payout_id is required' }, { status: 400 });
      const payout = await base44.asServiceRole.entities.Payout.get(payout_id)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!payout) return Response.json({ error: 'Payout not found' }, { status: 404 });
      if (payout.status === 'paid') return Response.json({ error: 'This payout is already marked paid' }, { status: 409 });
      const updated = await base44.asServiceRole.entities.Payout.update(payout_id, {
        status: 'paid',
        paid_date: new Date().toISOString(),
        note: note || 'Payout sent to the worker by GIG',
      });
      await notify(base44, payout.worker_id, 'payout_paid', 'Payout sent', `Your payout of $${Number(payout.amount).toFixed(2)} has been marked paid.`, '/earnings');
      await audit(base44, user, 'mark_payout_paid', 'Payout', payout_id, `amount=${payout.amount}`);
      return Response.json({ ok: true, payout: updated });
    }

    if (action === 'log') {
      await audit(base44, user, body.entry_action || 'admin_action', body.target_type, body.target_id, body.details);
      return Response.json({ ok: true });
    }

    if (action === 'settings_preview') {
      const settings = await getSettings(base44);
      return Response.json({ ok: true, settings });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}