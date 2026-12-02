// Deposits, cancellation tiers, penalties and payout math shared by the payment functions.
const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));

export const DEFAULT_TIERS = [
  { label: 'More than 24 hours before the job', hours_before: 24, fee_percent: 0 },
  { label: 'Between 24 and 12 hours before', hours_before: 12, fee_percent: 20 },
  { label: 'Between 12 and 6 hours before', hours_before: 6, fee_percent: 35 },
  { label: 'Between 6 and 2 hours before', hours_before: 2, fee_percent: 50 },
  { label: 'Less than 2 hours before', hours_before: 0, fee_percent: 75 },
];

export function tiers(settings) {
  const list = Array.isArray(settings?.cancellation_tiers) && settings.cancellation_tiers.length
    ? settings.cancellation_tiers
    : DEFAULT_TIERS;
  return [...list].sort((a, b) => Number(b.hours_before) - Number(a.hours_before));
}

// Which tier applies right now. `stage` covers the worker-already-arrived and work-started windows.
export function cancellationTier(settings, scheduledStart, { stage = '', now = Date.now() } = {}) {
  if (stage === 'after_arrival') {
    return {
      label: 'After the worker arrived',
      fee_percent: Math.min(100, Number(settings?.after_arrival_fee_percent ?? 100)),
      hours_before: 0,
      stage,
    };
  }
  if (stage === 'after_start') {
    return {
      label: 'After the job started',
      fee_percent: Math.min(100, Number(settings?.after_start_fee_percent ?? 100)),
      hours_before: 0,
      stage,
    };
  }
  const startMs = scheduledStart ? new Date(scheduledStart).getTime() : null;
  if (!startMs || Number.isNaN(startMs)) {
    return { label: 'No scheduled start recorded', fee_percent: 0, hours_before: null };
  }
  const hoursUntil = Math.round(((startMs - now) / 3600000) * 10) / 10;
  const list = tiers(settings);
  const match = list.find((t) => hoursUntil >= Number(t.hours_before)) || list[list.length - 1];
  return {
    label: match.label || `Inside ${match.hours_before}h`,
    fee_percent: Math.min(100, Math.max(0, Number(match.fee_percent) || 0)),
    hours_before: match.hours_before,
    hours_until: hoursUntil,
  };
}

// A deposit is only ever quoted where the state's recorded policy permits one.
export function depositQuote(settings, amount, stateProfile) {
  const gross = Math.max(0, Number(amount) || 0);
  const mode = settings?.deposit_mode || 'none';
  const stateName = stateProfile?.state_name || 'This state';
  const policy = stateProfile?.deposit_policy || 'not_reviewed';
  if (mode === 'none') return { required: false, amount: 0, mode, reason: 'No deposit is required for this booking.' };
  if (policy !== 'permitted') {
    return {
      required: false,
      amount: 0,
      mode,
      blocked: true,
      reason: `${stateName} has not approved customer deposits (${String(policy).replace(/_/g, ' ')}), so no deposit is collected.`,
    };
  }
  const raw = mode === 'percent'
    ? gross * (Number(settings?.deposit_percent ?? 20) / 100)
    : Number(settings?.deposit_fixed_amount ?? 0);
  const deposit = Math.min(gross, Math.max(0, Math.round(raw * 100) / 100));
  return {
    required: deposit > 0,
    amount: deposit,
    mode,
    reason: deposit > 0
      ? `A ${mode === 'percent' ? `${settings.deposit_percent}%` : 'fixed'} deposit of $${deposit.toFixed(2)} is required for this booking.`
      : 'No deposit is required for this booking.',
  };
}

export function cancellationMoney(amountPaid, feePercent) {
  const paid = Math.max(0, Number(amountPaid) || 0);
  const pct = Math.min(100, Math.max(0, Number(feePercent) || 0));
  const fee = Math.round(paid * (pct / 100) * 100) / 100;
  return { paid, fee, refund: Math.max(0, Math.round((paid - fee) * 100) / 100) };
}

export async function recordPenalty(base44, payload) {
  try {
    return await base44.asServiceRole.entities.Penalty.create(payload);
  } catch (e) {
    return null;
  }
}

export async function succeededPayments(base44, query) {
  return arr(await base44.asServiceRole.entities.Payment.filter({ ...query, status: { $in: ['succeeded', 'partially_refunded'] } }));
}

export function sumAmounts(rows, field = 'amount') {
  return Math.round(rows.reduce((total, row) => total + (Number(row[field]) || 0), 0) * 100) / 100;
}

// Provider refund. The idempotency key is derived from the payment and amount, so a retry cannot refund twice.
export async function providerRefund(base44, { payment, amount }) {
  const cents = Math.round(Number(amount) * 100);
  if (!payment?.payment_reference) throw new Error('This payment has no provider reference to refund');
  return base44.asServiceRole.payments.refund({
    payment_id: payment.payment_reference,
    amount: cents,
    idempotency_key: `gig-refund-${payment.id}-${cents}`,
  });
}

// Cancellation fees are only enforced where the state record permits one, and never exceed what was paid.
export function feePermittedFor(profile) {
  return Boolean(profile && profile.cancellation_fee_policy === 'permitted');
}