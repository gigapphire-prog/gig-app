import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { notify, audit } from '../../shared/gig.ts';

const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));
const round = (n) => Math.round((Number(n) || 0) * 100) / 100;
const DECISIONS = ['no_action', 'refund_customer', 'release_worker', 'warning_issued'];
const STATUSES = ['open', 'investigating', 'resolved_customer', 'resolved_worker', 'closed'];

// Dispute conversations, evidence, decisions and refund requests.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const action = body.action;
    const isAdmin = user.role === 'admin';

    const getDispute = async (id) => base44.asServiceRole.entities.Dispute.get(id)
      .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    const isParty = (d) => d.raised_by_id === user.id || d.against_id === user.id;
    const otherPartyId = (d) => (d.raised_by_id === user.id ? d.against_id : d.raised_by_id);

    if (action === 'messages') {
      const dispute = await getDispute(body.dispute_id);
      if (!dispute) return Response.json({ error: 'Dispute not found' }, { status: 404 });
      if (!isParty(dispute) && !isAdmin) return Response.json({ error: 'Forbidden' }, { status: 403 });
      const messages = arr(await base44.asServiceRole.entities.DisputeMessage.filter(
        { dispute_id: dispute.id }, { sort: 'created_date', limit: 200 },
      ));
      return Response.json({ messages });
    }

    if (action === 'message') {
      const dispute = await getDispute(body.dispute_id);
      if (!dispute) return Response.json({ error: 'Dispute not found' }, { status: 404 });
      if (!isParty(dispute) && !isAdmin) return Response.json({ error: 'Forbidden' }, { status: 403 });
      if (dispute.status === 'closed' && !isAdmin) return Response.json({ error: 'This dispute is closed. Contact support to reopen it.' }, { status: 409 });

      const text = String(body.body || '').trim();
      const attachments = Array.isArray(body.attachments) ? body.attachments.filter(Boolean).slice(0, 10) : [];
      if (!text && attachments.length === 0) return Response.json({ error: 'Write a message or attach evidence' }, { status: 400 });

      const message = await base44.asServiceRole.entities.DisputeMessage.create({
        dispute_id: dispute.id,
        job_id: dispute.job_id || '',
        raised_by_id: dispute.raised_by_id || '',
        against_id: dispute.against_id || '',
        author_id: user.id,
        author_name: user.full_name || user.email,
        author_role: isAdmin ? 'admin' : (dispute.raised_by_id === user.id ? (dispute.raised_by_role || 'customer') : (dispute.raised_by_role === 'customer' ? 'worker' : 'customer')),
        body: text,
        attachments,
      });

      if (dispute.status === 'open' && isAdmin) {
        await base44.asServiceRole.entities.Dispute.update(dispute.id, { status: 'investigating' }).catch(() => {});
      }

      const label = dispute.job_title || 'your job';
      if (isAdmin) {
        await notify(base44, dispute.raised_by_id, 'dispute_message', 'Message from GIG support', `GIG support added a message to the dispute on "${label}".`, '/report');
        await notify(base44, dispute.against_id, 'dispute_message', 'Message from GIG support', `GIG support added a message to the dispute on "${label}".`, '/report');
      } else {
        await notify(base44, otherPartyId(dispute), 'dispute_message', 'New message on a dispute', `${user.full_name || user.email} added a message to the dispute on "${label}".`, '/report');
      }
      await audit(base44, user, 'dispute_message', 'Dispute', dispute.id, `author=${isAdmin ? 'admin' : 'party'}; attachments=${attachments.length}`);
      return Response.json({ ok: true, message });
    }

    if (action === 'request_refund') {
      const dispute = await getDispute(body.dispute_id);
      if (!dispute) return Response.json({ error: 'Dispute not found' }, { status: 404 });
      if (!isParty(dispute) && !isAdmin) return Response.json({ error: 'Forbidden' }, { status: 403 });

      const payments = arr(await base44.asServiceRole.entities.Payment.filter({ job_id: dispute.job_id }, { sort: '-created_date', limit: 20 }));
      const payment = payments.find((p) => ['succeeded', 'partially_refunded', 'disputed'].includes(p.status));
      if (!payment) return Response.json({ error: 'No settled payment exists for this job, so there is nothing to refund' }, { status: 409 });

      const open = arr(await base44.asServiceRole.entities.Refund.filter({ payment_id: payment.id }, { sort: '-created_date', limit: 20 }))
        .filter((r) => ['requested', 'approved'].includes(r.status));
      if (open.length) return Response.json({ error: 'A refund for this payment is already awaiting review' }, { status: 409 });

      const already = round(payment.refunded_amount || 0);
      const max = round((Number(payment.amount) || 0) - already);
      const amount = round(body.amount || max);
      if (amount <= 0 || amount > max) return Response.json({ error: `Refund must be between $0.01 and $${max.toFixed(2)}` }, { status: 400 });

      const refund = await base44.asServiceRole.entities.Refund.create({
        payment_id: payment.id,
        job_id: dispute.job_id || '',
        job_title: dispute.job_title || '',
        booking_id: dispute.booking_id || '',
        customer_id: payment.customer_id || '',
        customer_email: payment.customer_email || '',
        worker_id: payment.worker_id || '',
        amount,
        reason: `Dispute refund: ${dispute.reason}`,
        refund_type: 'dispute',
        status: 'requested',
        requested_by: user.email,
        admin_approved: false,
        decision_notes: '',
      });
      await base44.asServiceRole.entities.Dispute.update(dispute.id, { refund_id: refund.id });
      await notify(base44, otherPartyId(dispute), 'refund_requested', 'Refund requested on a dispute', `A refund of $${amount.toFixed(2)} was submitted for review on "${dispute.job_title || 'a job'}".`, '/report');
      await audit(base44, user, 'dispute_refund_request', 'Refund', refund.id, `dispute=${dispute.id}; amount=${amount}`);
      return Response.json({ ok: true, refund });
    }

    if (action === 'admin_decide') {
      if (!isAdmin) return Response.json({ error: 'Administrator access required' }, { status: 403 });
      const dispute = await getDispute(body.dispute_id);
      if (!dispute) return Response.json({ error: 'Dispute not found' }, { status: 404 });

      const status = body.status || dispute.status;
      const decision = body.decision || 'none';
      if (!STATUSES.includes(status)) return Response.json({ error: 'Unknown dispute status' }, { status: 400 });
      if (![...DECISIONS, 'none'].includes(decision)) return Response.json({ error: 'Unknown decision' }, { status: 400 });
      const notes = String(body.notes || '').trim();
      if (['resolved_customer', 'resolved_worker', 'closed'].includes(status) && notes.length < 5) {
        return Response.json({ error: 'Record the reasoning for this decision before resolving the dispute' }, { status: 400 });
      }

      const updated = await base44.asServiceRole.entities.Dispute.update(dispute.id, {
        status,
        decision,
        resolution_notes: notes || dispute.resolution_notes || '',
        resolved_by: user.email,
        ...(status === 'closed' ? { closed_at: new Date().toISOString() } : {}),
      });

      const outcome = status === 'resolved_customer' ? 'resolved in the customer\'s favour'
        : status === 'resolved_worker' ? 'resolved in the worker\'s favour'
          : status === 'closed' ? 'closed' : 'under investigation';
      await notify(base44, dispute.raised_by_id, 'dispute_update', 'Dispute updated', `The dispute on "${dispute.job_title || 'your job'}" was ${outcome}. ${notes}`, '/report');
      await notify(base44, dispute.against_id, 'dispute_update', 'Dispute updated', `The dispute on "${dispute.job_title || 'your job'}" was ${outcome}. ${notes}`, '/report');
      await audit(base44, user, 'decide_dispute', 'Dispute', dispute.id, `status=${status}; decision=${decision}; ${notes}`);
      return Response.json({ ok: true, dispute: updated });
    }

    return Response.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    console.error('disputeOps failed', error?.message);
    return Response.json({ error: error.message }, { status: 500 });
  }
}