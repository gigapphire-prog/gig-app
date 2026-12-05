export const AGREEMENT_VERSION = '1.0';

export const DOCUMENTS = [
  {
    type: 'customer_terms',
    title: 'Platform terms and conditions',
    roles: ['customer'],
    summary: 'How GIG works, what you can expect from a worker, and what we expect from you.',
    body: (ctx) => [
      'GIG is a marketplace that connects customers with independent workers. GIG does not perform the work itself and is not the employer of the workers you hire.',
      `A membership is required to book services. Membership is ${ctx.subscriptionPrice} per month after a ${ctx.trialDays}-day free trial, renews automatically, and can be cancelled at any time. Cancelling stops future renewal charges and does not refund periods already used.`,
      'You agree to describe the work accurately, provide safe access to the service location, and pay the amount you agreed to for completed work.',
      'GIG may suspend or close an account that repeatedly breaches these terms, subject to review.',
    ],
  },
  {
    type: 'worker_terms',
    title: 'Worker terms and conditions',
    roles: ['worker'],
    summary: 'The rules for accepting and completing work through GIG.',
    body: () => [
      'You are an independent worker. You decide which jobs to accept, when you are available, and how you perform the work.',
      'You may only accept work you are legally authorized to perform, in states and trade categories approved on the platform, and you must hold the licenses, certifications and insurance the applicable state requires.',
      'You must keep your documentation current. Expired or missing documents can restrict regulated work and pause new bookings.',
      'Your reliability score reflects completed work, cancellations, no-shows, punctuality and customer reports. Repeated problems can lead to warnings, booking restrictions, suspension or termination after review.',
    ],
  },
  {
    type: 'liability_disclosure',
    title: 'Liability disclosure',
    roles: ['customer', 'worker'],
    summary: 'What GIG is and is not responsible for.',
    body: () => [
      'Work arranged through GIG is performed by independent workers, not by GIG. Each party is responsible for its own acts and omissions.',
      'GIG does not provide insurance covering the work performed, the property worked on, or any injury arising from it. Any insurance that applies comes from the worker or the customer, and where a state requires a worker to carry insurance, that coverage is verified as a credential.',
      'Nothing in this disclosure excludes or limits liability that cannot be excluded or limited under applicable law, and no agreement on this platform eliminates all legal liability.',
      'Disputes about work quality, damage or payment should first be reported to GIG so they can be reviewed and, where appropriate, resolved through a refund or penalty decision.',
    ],
  },
  {
    type: 'contractor_disclosure',
    title: 'Independent contractor relationship disclosure',
    roles: ['worker'],
    summary: 'How your relationship with GIG is classified.',
    body: () => [
      'You provide services as an independent contractor. You are not an employee, agent or partner of GIG.',
      'You are responsible for your own taxes, tools, insurance and business registrations required in the states where you work.',
      'GIG does not control the manner or means of the work, does not set your hours beyond the schedule you agree to for a booking, and does not prohibit you from working elsewhere.',
      'Where a state applies a different classification test, the requirements recorded for that state take precedence over this summary.',
    ],
  },
  {
    type: 'service_waiver',
    title: 'Service waiver',
    roles: ['customer'],
    summary: 'Acknowledgment before a worker enters your property.',
    body: () => [
      'You confirm you are authorized to request the work at the service address and that the site is safe to access.',
      'You acknowledge that some work carries inherent risk, including work on existing structures, utilities or installed systems, and that a worker may stop work and report a hazard instead of continuing.',
      'This waiver records your acknowledgment. It does not waive rights that cannot be waived under applicable law and does not transfer responsibility for a worker’s negligence to you.',
    ],
  },
  {
    type: 'cancellation_policy',
    title: 'Cancellation policy',
    roles: ['customer', 'worker'],
    summary: 'How cancellation windows and fees work.',
    body: (ctx) => [
      `Cancelling well ahead of the booking start is free. Inside the final ${ctx.windowHours} hours, a fee may apply based on how close to the start the cancellation happens.`,
      'A cancellation fee is only charged where the state recorded for the booking permits it, and the exact amount is shown before you confirm a cancellation.',
      'A worker who cancels an accepted job records a reliability event. Repeated worker cancellations can lead to booking restrictions.',
      'If a job is cancelled after work has started, the fee reflects the work already performed. Where a deposit was paid, any refund is calculated from the amount actually paid and requires GIG approval.',
    ],
  },
  {
    type: 'payment_disclosure',
    title: 'Deposit and payment disclosures',
    roles: ['customer'],
    summary: 'How deposits, fees and refunds are handled.',
    body: (ctx) => [
      ctx.depositText,
      'Card details are handled by the payment provider. GIG does not store card numbers or security codes.',
      'Refunds are issued by the payment provider only after GIG reviews and approves a request. Refunds are never issued to a different card or account than the one used to pay.',
      'Cancellation fees, deposits and refunds follow the state record for the booking. Where a state’s recorded law does not permit a fee, no fee is charged.',
    ],
  },
];

export function documentsFor(role) {
  return DOCUMENTS.filter((doc) => doc.roles.includes(role));
}

export function documentBody(doc, settings = {}) {
  const mode = settings.deposit_mode || 'none';
  const depositText = mode === 'percent'
    ? `A deposit of ${Number(settings.deposit_percent ?? 20)}% of the agreed amount may be required to hold a booking, collected through the payment provider and recorded against that booking.`
    : mode === 'fixed'
      ? `A fixed deposit of ${Number(settings.deposit_fixed_amount ?? 25)} may be required to hold a booking, collected through the payment provider and recorded against that booking.`
      : 'No deposit is currently required to hold a booking.';
  return doc.body({
    subscriptionPrice: `$${Number(settings.subscription_price ?? 14.99).toFixed(2)}`,
    workerSubscriptionPrice: `$${Number(settings.worker_license_price ?? 20).toFixed(2)}`,
    trialDays: Number(settings.trial_days ?? 3),
    windowHours: Number(settings.cancellation_window_hours ?? 24),
    depositText,
  });
}

export function hashText(text) {
  let hash = 5381;
  for (let i = 0; i < text.length; i += 1) {
    hash = ((hash << 5) + hash + text.charCodeAt(i)) & 0xffffffff;
  }
  return `v${AGREEMENT_VERSION}-${(hash >>> 0).toString(16)}`;
}