// Shared server helpers for GIG marketplace functions.
export const DEFAULT_SETTINGS = {
  commission_rate: 20,
  general_labor_commission_rate: 10,
  licensed_commission_rate: 0,
  worker_license_price: 20,
  subscription_price: 14.99,
  trial_days: 3,
  subscriptions_enabled: true,
  subscription_required: false,
  promo_access_enabled: false,
  same_day_enabled: true,
  booking_lead_hours: 2,
  cancellation_window_hours: 24,
  cancellation_fee_percent: 20,
  announcement: '',
  support_email: '',
  launch_state: 'Nationwide',
};

export async function getSettings(base44) {
  try {
    const rows = await base44.asServiceRole.entities.PlatformSettings.list('-created_date', 1);
    const row = Array.isArray(rows) ? rows[0] : (rows?.items || [])[0];
    return { ...DEFAULT_SETTINGS, ...(row || {}) };
  } catch (e) {
    return { ...DEFAULT_SETTINGS };
  }
}

async function resolveEmail(base44, userId, email) {
  if (email) return email;
  try {
    const user = await base44.asServiceRole.entities.User.get(userId);
    return user?.email || '';
  } catch (e) {
    return '';
  }
}

// Public app address used in outbound email links.
const APP_URL = 'https://momentum-app-copy-copy-ab7092a9.base44.app';

export async function notify(base44, userId, type, title, body, link, email, template) {
  if (!userId && !email) return;
  if (userId) {
    try {
      await base44.asServiceRole.entities.Notification.create({ user_id: userId, type, title, body, link, read: false });
    } catch (e) {
      // notifications must never break the workflow
    }
  }
  // Transactional email to registered app users. Delivery problems never break the workflow.
  try {
    const to = await resolveEmail(base44, userId, email);
    if (!to) return;
    if (template?.name) {
      // Designed template. The template's own title is the subject.
      await base44.asServiceRole.integrations.Core.SendEmail({
        to,
        template_name: template.name,
        variables: { ...(template.variables || {}), action_url: link ? `${APP_URL}${link}` : APP_URL },
        category: 'transactional',
      });
    } else {
      await base44.asServiceRole.integrations.Core.SendEmail({
        to,
        subject: `GIG · ${title}`,
        body: `${body}\n\n${link ? `Open in GIG: ${APP_URL}${link}` : ''}\n\nYou are receiving this because you have a GIG account.`,
        category: 'transactional',
      });
    }
  } catch (e) {
    // email delivery is best effort
  }
}

// Alert every administrator about work that needs a decision.
export async function notifyAdmins(base44, type, title, body, link) {
  try {
    const rows = await base44.asServiceRole.entities.User.list();
    const users = Array.isArray(rows) ? rows : (rows?.items || []);
    for (const admin of users.filter((u) => u.role === 'admin')) {
      await notify(base44, admin.id, type, title, body, link, admin.email);
    }
  } catch (e) {
    // alerts must never break the workflow
  }
}

export async function audit(base44, user, action, targetType, targetId, details) {
  try {
    await base44.asServiceRole.entities.AdminAuditLog.create({
      actor_id: user?.id || '',
      actor_email: user?.email || '',
      action,
      target_type: targetType || '',
      target_id: targetId || '',
      details: details || '',
    });
  } catch (e) {
    // audit failures must not break the workflow
  }
}

export function commissionFor(amount, rate) {
  const gross = Number(amount) || 0;
  const pct = Number(rate) || 0;
  const commission = Math.round(gross * (pct / 100) * 100) / 100;
  const earnings = Math.round((gross - commission) * 100) / 100;
  return { gross, commission, earnings };
}

export async function getWorkerForUser(base44, user) {
  const rows = await base44.asServiceRole.entities.WorkerProfile.filter({ user_id: user.id });
  return Array.isArray(rows) ? rows[0] : (rows?.items || [])[0];
}

export async function tradeRequiresLicense(base44, tradeName) {
  if (!tradeName) return false;
  try {
    const rows = await base44.asServiceRole.entities.TradeCategory.filter({ name: tradeName });
    const cat = Array.isArray(rows) ? rows[0] : (rows?.items || [])[0];
    return Boolean(cat?.requires_license);
  } catch (e) {
    return false;
  }
}

export async function hasApprovedCredential(base44, workerId, tradeName) {
  const rows = await base44.asServiceRole.entities.WorkerCredential.filter({ worker_id: workerId, status: 'approved' });
  const list = Array.isArray(rows) ? rows : (rows?.items || []);
  return list.some((c) => c.trade === tradeName && ['license', 'certification'].includes(c.credential_type));
}

export async function ensureConversation(base44, job, worker) {
  try {
    const rows = await base44.asServiceRole.entities.Conversation.filter({ job_id: job.id });
    const existing = (Array.isArray(rows) ? rows : (rows?.items || []))[0];
    if (existing) return existing;
    return await base44.asServiceRole.entities.Conversation.create({
      job_id: job.id,
      job_title: job.title,
      customer_id: job.customer_id,
      customer_name: job.customer_name || 'Customer',
      worker_id: worker.user_id,
      worker_name: worker.full_name,
      members: [job.customer_id, worker.user_id],
      last_message: '',
      last_message_at: new Date().toISOString(),
    });
  } catch (e) {
    return null;
  }
}

export function buildBooking(job, workerId, workerEmail) {
  const start = job.scheduled_start || (job.preferred_date ? `${job.preferred_date}T${(job.preferred_time || '09:00')}:00` : new Date().toISOString());
  const hours = Number(job.duration_hours) || 2;
  const startDate = new Date(start);
  const endDate = new Date(startDate.getTime() + hours * 3600 * 1000);
  return {
    job_id: job.id,
    job_title: job.title,
    customer_id: job.customer_id,
    customer_email: job.customer_email,
    worker_id: workerId,
    worker_email: workerEmail,
    scheduled_start: startDate.toISOString(),
    scheduled_end: endDate.toISOString(),
    status: 'confirmed',
    notes: '',
  };
}

export const AGREEMENT_VERSION = '1.0';
const ACTIVE_SUBSCRIPTION_STATES = ['active', 'promo', 'trialing'];

export function subscriptionIsActive(worker) {
  return ACTIVE_SUBSCRIPTION_STATES.includes(worker?.subscription_status);
}

// A subscribed worker pays 0% commission; everyone else pays the platform rate.
export function commissionRateFor(settings, worker) {
  const base = Number(settings?.commission_rate ?? 20);
  return subscriptionIsActive(worker) ? 0 : base;
}

export async function recordAgreement(base44, { user, role, type, job, policySnapshot, version }) {
  try {
    return await base44.asServiceRole.entities.AgreementAcceptance.create({
      user_id: user.id,
      user_email: user.email,
      user_name: user.full_name || user.email,
      role: role || 'customer',
      agreement_type: type,
      version: version || AGREEMENT_VERSION,
      accepted_at: new Date().toISOString(),
      job_id: job?.id || '',
      job_title: job?.title || '',
      state: job?.state || '',
      trade: job?.trade || '',
      policy_snapshot: policySnapshot || '',
    });
  } catch (e) {
    return null;
  }
}

// Prevents a worker from being booked into two overlapping jobs.
export async function findBookingConflict(base44, workerUserId, startISO, endISO, excludeJobId) {
  if (!workerUserId || !startISO) return null;
  const rows = await base44.asServiceRole.entities.Booking.filter({
    worker_id: workerUserId,
    status: { $in: ['confirmed', 'on_the_way', 'in_progress'] },
  });
  const list = Array.isArray(rows) ? rows : (rows?.items || []);
  const start = new Date(startISO).getTime();
  const end = new Date(endISO).getTime();
  const conflict = list.find((b) => {
    if (excludeJobId && b.job_id === excludeJobId) return false;
    const bookedStart = new Date(b.scheduled_start).getTime();
    const bookedEnd = b.scheduled_end ? new Date(b.scheduled_end).getTime() : bookedStart + 2 * 3600 * 1000;
    return start < bookedEnd && bookedStart < end;
  });
  return conflict || null;
}

export function bookingWindow(job, startISO) {
  const hours = Number(job?.duration_hours) || 2;
  const start = startISO || job?.scheduled_start || (job?.preferred_date ? `${job.preferred_date}T${job?.preferred_time || '09:00'}:00` : new Date().toISOString());
  return { start, end: new Date(new Date(start).getTime() + hours * 3600 * 1000).toISOString() };
}