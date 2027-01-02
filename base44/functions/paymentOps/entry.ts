// Deposits, refunds, penalties and worker payouts. Money only moves through the payment provider.
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { notify, notifyAdmins, getSettings, audit } from '../../shared/gig.ts';
import { getStateProfile } from '../../shared/compliance.ts';
import {
  cancellationMoney,
  cancellationTier,
  depositQuote,
  feePermittedFor,
  providerRefund,
  recordPenalty,
  succeededPayments,
  sumAmounts,
} from '../../shared/payments.ts';

const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));
const round = (n) => Math.round((Number(n) || 0) * 100) / 100;

async function readPurchase(base44, checkoutId) {
  const res = await base44.asServiceRole.payments.listPurchases({ checkout_id: checkoutId });
  const data = res?.items ? res : (res?.data || res);
  const items = Array.isArray(data) ? data : (data?.items || []);
  return items[0] || null;
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const action = body.action;
    const isAdmin = user.role === 'admin';
    const settings = await getSettings(base44);

    const loadBooking = async (id) => base44.asServiceRole.entities.Booking.get(id)
      .catch((e) => (e.status === 404 ? null : Promise.reject(e)));

    // ---------- Deposit quote: what is due, and the cancellation terms shown before checkout ----------
    if (action === 'quote') {
      const booking = await loadBooking(body.booking_id);
      if (!booking) return Response.json({ error: 'Booking not found' }, { status: 404 });
      if (booking.customer_id !== user.id && booking.worker_id !== user.id && !isAdmin) {
        return Response.json({ error: 'Forbidden' }, { status: 403 });
      }
      const job = booking.job_id ? await base44.asServiceRole.entities.Job.get(booking.job_id).catch(() => null) : null;
      const resolved = await getStateProfile(base44, booking.state);
      const amount = Number(job?.quoted_amount || job?.budget || 0);
      const deposit = depositQuote(settings, amount, resolved?.profile);
      const tier = cancellationTier(settings, booking.scheduled_start, { stage: booking.status === 'in_progress' ? 'after_start' : '' });
      const deposits = await succeededPayments(base44, { booking_id: booking.id, purchase_type: 'deposit' });
      const paidDeposit = sumAmounts(deposits);
      return Response.json({
        booking_id: booking.id,
        job_amount: amount,
        deposit: { ...deposit, paid: paidDeposit, paid_status: booking.deposit_status || 'not_required' },
        cancellation: {
          ...tier,
          fee_allowed: feePermittedFor(resolved?.profile),
          state: booking.state,
          state_policy: resolved?.profile?.cancellation_fee_policy || 'not_reviewed',
          estimated_fee: cancellationMoney(paidDeposit || amount, feePermittedFor(resolved?.profile) ? tier.fee_percent : 0).fee,
        },
      });
    }

    // ---------- Customer deposit checkout ----------
    if (action === 'create_deposit') {
      const booking = await loadBooking(body.booking_id);
      if (!booking) return Response.json({ error: 'Booking not found' }, { status: 404 });
      if (booking.customer_id !== user.id && !isAdmin) return Response.json({ error: 'Forbidden' }, { status: 403 });
      if (['cancelled', 'cancelled_by_customer', 'cancelled_by_worker', 'declined', 'expired'].includes(booking.status)) {
        return Response.json({ error: 'This booking can no longer take a deposit' }, { status: 409 });
      }

      const already = arr(await base44.asServiceRole.entities.Payment.filter({ booking_id: booking.id, purchase_type: 'deposit' }));
      if (already.some((p) => p.status === 'succeeded')) {
        return Response.json({ error: 'The deposit for this booking is already paid' }, { status: 409 });
      }
      const open = already.find((p) => ['pending', 'processing'].includes(p.status) && p.checkout_id);
      if (open) return Response.json({ error: 'A deposit checkout is already open for this booking. Finish it before starting another.' }, { status: 409 });

      const job = booking.job_id ? await base44.asServiceRole.entities.Job.get(booking.job_id).catch(() => null) : null;
      const resolved = await getStateProfile(base44, booking.state);
      const quote = depositQuote(settings, Number(job?.quoted_amount || job?.budget || 0), resolved?.profile);
      if (!quote.required) return Response.json({ error: quote.reason, deposit: quote }, { status: 400 });

      try {
        const checkout = await base44.asServiceRole.payments.createCheckout({
          items: [{ name: `GIG deposit: ${booking.job_title || booking.service_category}`, amount: Math.round(quote.amount * 100), quantity: 1 }],
          success_path: `/book?deposit=success&booking=${booking.id}`,
        });
        const payment = await base44.asServiceRole.entities.Payment.create({
          purchase_type: 'deposit',
          booking_id: booking.id,
          job_id: booking.job_id || '',
          job_title: booking.job_title || booking.service_category || 'Booking deposit',
          customer_id: booking.customer_id,
          customer_email: booking.customer_email,
          worker_id: booking.worker_id || '',
          worker_email: booking.worker_email || '',
          amount: quote.amount,
          status: 'pending',
          checkout_id: checkout.checkout_id,
          state: booking.state || '',
          provider: 'base44_payments',
          description: `Deposit for booking ${booking.booking_ref || booking.id}`,
        });
        await base44.asServiceRole.entities.Booking.update(booking.id, { deposit_status: 'pending' });
        return Response.json({ url: checkout.redirect_url, checkout_id: checkout.checkout_id, payment_id: payment.id, deposit: quote });
      } catch (err) {
        console.error('paymentOps: deposit checkout failed', err?.message);
        return Response.json({ error: err?.message || 'Could not start the deposit checkout' }, { status: 502 });
      }
    }

    if (action === 'confirm_deposit') {
      const query = body.checkout_id
        ? { checkout_id: body.checkout_id }
        : body.booking_id
          ? { booking_id: body.booking_id, purchase_type: 'deposit' }
          : { worker_id: user.id, purchase_type: 'worker_deposit' };
      const pending = arr(await base44.asServiceRole.entities.Payment.filter(query))
        .filter((p) => ['pending', 'processing'].includes(p.status));
      const results = [];
      for (const payment of pending) {
        if (!isAdmin && payment.customer_id !== user.id && payment.worker_id !== user.id) continue;
        if (!payment.checkout_id) { results.push({ id: payment.id, status: 'no_checkout' }); continue; }
        const purchase = await readPurchase(base44, payment.checkout_id);
        if (!purchase || purchase.status !== 'paid') {
          results.push({ id: payment.id, status: purchase?.status || 'pending' });
          continue;
        }
        await base44.asServiceRole.entities.Payment.update(payment.id, {
          status: 'succeeded',
          paid_at: new Date().toISOString(),
          payment_reference: purchase.payment_id || '',
        });
        if (payment.purchase_type === 'worker_deposit') {
          await notify(base44, payment.worker_id, 'deposit_paid', 'Deposit received',
            `Your worker deposit of $${round(payment.amount).toFixed(2)} is paid and recorded on your account.`, '/earnings', payment.worker_email);
          results.push({ id: payment.id, status: 'granted' });
          continue;
        }
        if (payment.booking_id) {
          await base44.asServiceRole.entities.Booking.update(payment.booking_id, { deposit_status: 'paid' }).catch(() => {});
        }
        await notify(base44, payment.customer_id, 'deposit_paid', 'Deposit received',
          `Your deposit of $${round(payment.amount).toFixed(2)} for "${payment.job_title}" is paid and recorded against your booking.`, '/payments', payment.customer_email);
        await notify(base44, payment.worker_id, 'deposit_paid', 'Deposit received',
          `The customer paid the $${round(payment.amount).toFixed(2)} deposit for "${payment.job_title}".`, '/schedule', payment.worker_email);
        results.push({ id: payment.id, status: 'granted' });
      }
      return Response.json({ results, confirmed: results.filter((r) => r.status === 'granted').length });
    }

    // ---------- Cancellation quote (no money moves) ----------
    if (action === 'cancel_quote') {
      const booking = await loadBooking(body.booking_id);
      if (!booking) return Response.json({ error: 'Booking not found' }, { status: 404 });
      if (booking.customer_id !== user.id && booking.worker_id !== user.id && !isAdmin) {
        return Response.json({ error: 'Forbidden' }, { status: 403 });
      }
      const resolved = await getStateProfile(base44, booking.state);
      const stage = body.stage || (booking.status === 'in_progress' ? 'after_start' : booking.status === 'on_the_way' ? 'after_arrival' : '');
      const tier = cancellationTier(settings, booking.scheduled_start, { stage });
      const paidRows = await succeededPayments(base44, { booking_id: booking.id });
      const jobRows = booking.job_id ? await succeededPayments(base44, { job_id: booking.job_id }) : [];
      const paid = sumAmounts(paidRows) + sumAmounts(jobRows);
      const allowed = feePermittedFor(resolved?.profile);
      const money = cancellationMoney(paid, allowed ? tier.fee_percent : 0);
      return Response.json({
        booking_id: booking.id,
        tier,
        fee_allowed: allowed,
        state: booking.state,
        state_policy: resolved?.profile?.cancellation_fee_policy || 'not_reviewed',
        paid,
        fee: money.fee,
        refund: money.refund,
        note: allowed
          ? `${tier.label}: ${tier.fee_percent}% of $${paid.toFixed(2)} is retained.`
          : `${booking.state || 'This state'} has not approved cancellation fees (${String(resolved?.profile?.cancellation_fee_policy || 'not reviewed').replace(/_/g, ' ')}), so no fee applies.`,
      });
    }

    // ---------- Refunds ----------
    if (action === 'request_refund') {
      const payment = await base44.asServiceRole.entities.Payment.get(body.payment_id)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!payment) return Response.json({ error: 'Payment not found' }, { status: 404 });
      const participant = payment.customer_id === user.id || payment.worker_id === user.id;
      if (!participant && !isAdmin) return Response.json({ error: 'Forbidden' }, { status: 403 });
      if (!['succeeded', 'partially_refunded', 'disputed'].includes(payment.status)) {
        return Response.json({ error: 'Only a settled payment can be refunded' }, { status: 409 });
      }
      const already = round(payment.refunded_amount || 0);
      const max = round((Number(payment.amount) || 0) - already);
      const amount = round(body.amount || max);
      if (amount <= 0 || amount > max) return Response.json({ error: `Refund must be between $0.01 and $${max.toFixed(2)}` }, { status: 400 });

      const refund = await base44.asServiceRole.entities.Refund.create({
        payment_id: payment.id,
        job_id: payment.job_id || '',
        job_title: payment.job_title || '',
        booking_id: payment.booking_id || '',
        customer_id: payment.customer_id || '',
        customer_email: payment.customer_email || '',
        worker_id: payment.worker_id || '',
        amount,
        reason: body.reason || 'Refund requested',
        refund_type: body.refund_type || (payment.purchase_type === 'deposit' ? 'deposit' : 'partial'),
        status: 'requested',
        requested_by: user.email,
        admin_approved: false,
      });
      await audit(base44, user, 'request_refund', 'Payment', payment.id, `amount=${amount}; reason=${body.reason || ''}`);
      await notifyAdmins(base44, 'admin_refund_request', 'Refund requested', `${user.email} requested a $${amount.toFixed(2)} refund${payment.job_title ? ` on "${payment.job_title}"` : ''}.`, '/admin/payments');
      return Response.json({ ok: true, refund });
    }

    if (action === 'review_refund') {
      if (!isAdmin) return Response.json({ error: 'Forbidden' }, { status: 403 });
      const refund = await base44.asServiceRole.entities.Refund.get(body.refund_id)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!refund) return Response.json({ error: 'Refund not found' }, { status: 404 });
      if (refund.status === 'processed') return Response.json({ error: 'This refund was already processed' }, { status: 409 });

      if (body.approve !== true) {
        const denied = await base44.asServiceRole.entities.Refund.update(refund.id, {
          status: 'denied',
          decision_notes: body.notes || '',
          approved_by: user.email,
        });
        await audit(base44, user, 'deny_refund', 'Refund', refund.id, body.notes || '');
        await notify(base44, refund.customer_id, 'refund_denied', 'Refund not approved',
          `Your refund request for $${round(refund.amount).toFixed(2)} was reviewed and not approved. ${body.notes || ''}`, '/payments', refund.customer_email);
        return Response.json({ ok: true, refund: denied });
      }

      const payment = await base44.asServiceRole.entities.Payment.get(refund.payment_id)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!payment) return Response.json({ error: 'The original payment no longer exists' }, { status: 404 });
      const already = round(payment.refunded_amount || 0);
      const max = round((Number(payment.amount) || 0) - already);
      const amount = round(body.amount || refund.amount);
      if (amount <= 0 || amount > max) return Response.json({ error: `Refund must be between $0.01 and $${max.toFixed(2)}` }, { status: 400 });

      let provider = null;
      try {
        provider = await providerRefund(base44, { payment, amount });
      } catch (err) {
        console.error('paymentOps: provider refund failed', refund.id, err?.message);
        await base44.asServiceRole.entities.Refund.update(refund.id, {
          status: 'failed',
          decision_notes: err?.message || 'Provider refund failed',
          approved_by: user.email,
        });
        return Response.json({ error: err?.message || 'The provider refused the refund' }, { status: 502 });
      }

      const totalRefunded = round(already + amount);
      const fullyRefunded = totalRefunded >= round(Number(payment.amount) || 0);
      await base44.asServiceRole.entities.Payment.update(payment.id, {
        refunded_amount: totalRefunded,
        status: fullyRefunded ? 'refunded' : 'partially_refunded',
      });
      const processed = await base44.asServiceRole.entities.Refund.update(refund.id, {
        amount,
        status: 'processed',
        admin_approved: true,
        approved_by: user.email,
        processed_by: user.email,
        processed_at: new Date().toISOString(),
        provider_refund_id: provider?.refund_id || provider?.id || '',
        decision_notes: body.notes || '',
      });
      if (payment.job_id) {
        // Reverse the platform commission in proportion to what was refunded, and
        // reduce the worker's recorded earnings by the same share.
        const commissions = arr(await base44.asServiceRole.entities.Commission.filter({ job_id: payment.job_id }));
        const share = (Number(payment.amount) || 0) > 0 ? amount / Number(payment.amount) : 1;
        for (const commission of commissions) {
          const reversed = round((Number(commission.amount) || 0) * share);
          await base44.asServiceRole.entities.Commission.update(commission.id, {
            refunded_amount: round((Number(commission.refunded_amount) || 0) + reversed),
            status: fullyRefunded ? 'refunded' : commission.status,
          }).catch(() => {});
        }
        const job = await base44.asServiceRole.entities.Job.get(payment.job_id).catch(() => null);
        const patch = { refund_amount: totalRefunded };
        if (fullyRefunded) patch.payment_status = 'refunded';
        if (job && Number(job.worker_earnings || 0) > 0) {
          patch.worker_earnings = Math.max(0, round(Number(job.worker_earnings) - Number(payment.worker_earnings || job.worker_earnings) * share));
        }
        await base44.asServiceRole.entities.Job.update(payment.job_id, patch).catch(() => {});
      }
      if (payment.booking_id && fullyRefunded && payment.purchase_type === 'deposit') {
        await base44.asServiceRole.entities.Booking.update(payment.booking_id, { deposit_status: 'refunded' }).catch(() => {});
      }
      await notify(base44, payment.customer_id, 'refund_processed', 'Refund processed',
        `A refund of $${amount.toFixed(2)} was issued for "${payment.job_title || 'your payment'}".`, '/payments', payment.customer_email);
      await audit(base44, user, 'process_refund', 'Refund', refund.id, `amount=${amount}; payment=${payment.id}; provider=${processed.provider_refund_id}`);
      return Response.json({ ok: true, refund: processed });
    }

    // ---------- Worker deposits: only with disclosed terms, never silent ----------
    if (action === 'worker_deposit') {
      const worker = arr(await base44.asServiceRole.entities.WorkerProfile.filter({ user_id: user.id }))[0];
      if (!worker) return Response.json({ error: 'Create a worker profile first' }, { status: 400 });
      const paid = arr(await base44.asServiceRole.entities.Payment.filter({ worker_id: user.id, purchase_type: 'worker_deposit' }))
        .some((p) => p.status === 'succeeded');
      const amount = round(settings.worker_deposit_amount || 0);
      return Response.json({
        enabled: Boolean(settings.worker_deposit_enabled),
        required: Boolean(settings.worker_deposit_enabled) && amount > 0 && !paid,
        amount,
        refundable: settings.worker_deposit_refundable !== false,
        terms: settings.worker_deposit_terms || '',
        paid,
      });
    }

    if (action === 'create_worker_deposit') {
      const worker = arr(await base44.asServiceRole.entities.WorkerProfile.filter({ user_id: user.id }))[0];
      if (!worker) return Response.json({ error: 'Create a worker profile first' }, { status: 400 });
      if (!settings.worker_deposit_enabled) return Response.json({ error: 'Worker deposits are not enabled' }, { status: 400 });
      if (!String(settings.worker_deposit_terms || '').trim()) {
        return Response.json({ error: 'Worker deposit terms must be published before a deposit can be collected' }, { status: 400 });
      }
      const amount = round(settings.worker_deposit_amount || 0);
      if (amount <= 0) return Response.json({ error: 'No worker deposit amount is configured' }, { status: 400 });
      const existing = arr(await base44.asServiceRole.entities.Payment.filter({ worker_id: user.id, purchase_type: 'worker_deposit' }));
      if (existing.some((p) => p.status === 'succeeded')) return Response.json({ error: 'Your deposit is already paid' }, { status: 409 });
      if (existing.some((p) => ['pending', 'processing'].includes(p.status) && p.checkout_id)) {
        return Response.json({ error: 'A deposit checkout is already open' }, { status: 409 });
      }
      try {
        const checkout = await base44.asServiceRole.payments.createCheckout({
          items: [{ name: 'GIG worker deposit', amount: Math.round(amount * 100), quantity: 1 }],
          success_path: '/earnings?deposit=success',
        });
        await base44.asServiceRole.entities.Payment.create({
          purchase_type: 'worker_deposit',
          worker_id: user.id,
          worker_email: user.email,
          amount,
          status: 'pending',
          checkout_id: checkout.checkout_id,
          provider: 'base44_payments',
          description: 'Worker deposit',
        });
        return Response.json({ url: checkout.redirect_url, checkout_id: checkout.checkout_id });
      } catch (err) {
        console.error('paymentOps: worker deposit checkout failed', err?.message);
        return Response.json({ error: err?.message || 'Could not start the deposit checkout' }, { status: 502 });
      }
    }

    // ---------- Worker payouts ----------
    if (action === 'request_payout') {
      const worker = arr(await base44.asServiceRole.entities.WorkerProfile.filter({ user_id: user.id }))[0];
      if (!worker) return Response.json({ error: 'Create a worker profile first' }, { status: 400 });
      const jobs = arr(await base44.asServiceRole.entities.Job.filter({ assigned_worker_id: user.id, payment_status: 'paid' }));
      const earned = round(jobs.reduce((sum, job) => sum + (Number(job.worker_earnings) || 0), 0));
      const payouts = arr(await base44.asServiceRole.entities.Payout.filter({ worker_id: user.id }));
      const committed = round(payouts
        .filter((p) => ['requested', 'processing', 'paid'].includes(p.status))
        .reduce((sum, p) => sum + (Number(p.amount) || 0), 0));
      const available = round(earned - committed);
      const amount = round(body.amount || available);
      if (amount <= 0 || amount > available) {
        return Response.json({ error: `You can request up to $${available.toFixed(2)}` }, { status: 400 });
      }
      const payout = await base44.asServiceRole.entities.Payout.create({
        worker_id: user.id,
        worker_email: user.email,
        worker_name: worker.full_name || user.full_name || '',
        amount,
        job_ids: jobs.filter((j) => j.payment_status === 'paid').map((j) => j.id),
        status: 'requested',
        provider: worker.stripe_account_id ? 'stripe_connect' : 'manual',
        requested_date: new Date().toISOString(),
        note: body.note || 'Payout requested by worker',
      });
      await audit(base44, user, 'request_payout', 'Payout', payout.id, `amount=${amount}`);
      await notifyAdmins(base44, 'admin_payout_request', 'Payout requested', `${worker.full_name || user.email} requested a $${amount.toFixed(2)} payout.`, '/admin/payments');
      return Response.json({ ok: true, payout, available });
    }

    if (action === 'approve_payout') {
      if (!isAdmin) return Response.json({ error: 'Forbidden' }, { status: 403 });
      const payout = await base44.asServiceRole.entities.Payout.get(body.payout_id)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!payout) return Response.json({ error: 'Payout not found' }, { status: 404 });
      if (payout.status === 'paid') return Response.json({ error: 'This payout is already marked paid' }, { status: 409 });
      const updated = await base44.asServiceRole.entities.Payout.update(payout.id, {
        status: 'processing',
        approved_by: user.email,
        note: body.note || payout.note || 'Approved for transfer',
      });
      await notify(base44, payout.worker_id, 'payout_approved', 'Payout approved',
        `Your payout of $${round(payout.amount).toFixed(2)} was approved and is being sent to your payout account.`, '/earnings', payout.worker_email);
      await audit(base44, user, 'approve_payout', 'Payout', payout.id, `amount=${payout.amount}`);
      return Response.json({ ok: true, payout: updated });
    }

    // A payout is only marked paid once the provider returns a transfer reference.
    if (action === 'confirm_payout') {
      if (!isAdmin) return Response.json({ error: 'Forbidden' }, { status: 403 });
      const payout = await base44.asServiceRole.entities.Payout.get(body.payout_id)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
      if (!payout) return Response.json({ error: 'Payout not found' }, { status: 404 });
      if (body.failed) {
        const failed = await base44.asServiceRole.entities.Payout.update(payout.id, {
          status: 'failed',
          failure_reason: body.reason || 'Transfer failed',
        });
        await audit(base44, user, 'payout_failed', 'Payout', payout.id, body.reason || '');
        return Response.json({ ok: true, payout: failed });
      }
      if (!body.transfer_id) {
        return Response.json({ error: 'A provider transfer reference is required before a payout is marked paid' }, { status: 400 });
      }
      const paid = await base44.asServiceRole.entities.Payout.update(payout.id, {
        status: 'paid',
        stripe_transfer_id: body.transfer_id,
        paid_date: new Date().toISOString(),
      });
      await notify(base44, payout.worker_id, 'payout_paid', 'Payout sent',
        `Your payout of $${round(payout.amount).toFixed(2)} was sent. Transfer reference ${body.transfer_id}.`, '/earnings', payout.worker_email);
      await audit(base44, user, 'confirm_payout', 'Payout', payout.id, `transfer=${body.transfer_id}`);
      return Response.json({ ok: true, payout: paid });
    }

    // ---------- Admin: manual adjustment and penalty review ----------
    if (action === 'manual_adjustment') {
      if (!isAdmin) return Response.json({ error: 'Forbidden' }, { status: 403 });
      if (!body.user_id || !body.reason) return Response.json({ error: 'user_id and reason are required' }, { status: 400 });
      const penalty = await recordPenalty(base44, {
        user_id: body.user_id,
        user_email: body.user_email || '',
        user_role: body.user_role || 'customer',
        job_id: body.job_id || '',
        booking_id: body.booking_id || '',
        job_title: body.job_title || '',
        penalty_type: 'manual_adjustment',
        amount: round(body.amount || 0),
        points: Number(body.points) || 0,
        reason: body.reason,
        status: 'recorded',
        recorded_by: user.email,
      });
      await audit(base44, user, 'manual_adjustment', 'Penalty', penalty?.id || '', `${body.user_role || 'customer'} ${body.user_email || body.user_id}: ${body.reason}; amount=${round(body.amount || 0)}; points=${Number(body.points) || 0}`);
      return Response.json({ ok: true, penalty });
    }

    if (action === 'review_penalty') {
      if (!isAdmin) return Response.json({ error: 'Forbidden' }, { status: 403 });
      const updated = await base44.asServiceRole.entities.Penalty.update(body.penalty_id, {
        status: body.status || 'waived',
        reviewed_by: user.email,
        review_notes: body.notes || '',
      });
      await audit(base44, user, 'review_penalty', 'Penalty', body.penalty_id, `status=${body.status || 'waived'}; ${body.notes || ''}`);
      return Response.json({ ok: true, penalty: updated });
    }

    // ---------- Admin: revenue summary ----------
    if (action === 'revenue_summary') {
      if (!isAdmin) return Response.json({ error: 'Forbidden' }, { status: 403 });
      const payments = arr(await base44.asServiceRole.entities.Payment.list('-created_date', 500));
      const refunds = arr(await base44.asServiceRole.entities.Refund.list('-created_date', 500));
      const penalties = arr(await base44.asServiceRole.entities.Penalty.list('-created_date', 500));
      const succeeded = payments.filter((p) => ['succeeded', 'partially_refunded', 'refunded'].includes(p.status));
      const byMonth = {};
      const byState = {};
      succeeded.forEach((p) => {
        const month = String(p.paid_at || p.created_date || '').slice(0, 7) || 'unknown';
        const state = p.state || 'unset';
        byMonth[month] = round((byMonth[month] || 0) + (Number(p.amount) || 0));
        byState[state] = round((byState[state] || 0) + (Number(p.amount) || 0));
      });
      return Response.json({
        gross: sumAmounts(succeeded),
        deposits: sumAmounts(succeeded.filter((p) => p.purchase_type === 'deposit')),
        commission: sumAmounts(succeeded, 'commission_amount'),
        refunded: sumAmounts(refunds.filter((r) => r.status === 'processed')),
        fees_retained: sumAmounts(penalties.filter((p) => p.penalty_type === 'cancellation_fee' && p.status === 'charged')),
        penalties: penalties.length,
        by_month: Object.entries(byMonth).sort().map(([month, amount]) => ({ month, amount })),
        by_state: Object.entries(byState).sort().map(([state, amount]) => ({ state, amount })),
      });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    console.error('paymentOps failed', error?.message);
    return Response.json({ error: error?.message || 'Payment operation failed' }, { status: 500 });
  }
}