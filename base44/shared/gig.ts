// Shared server helpers for GIG marketplace functions.
export const DEFAULT_SETTINGS = {
  commission_rate: 20,
  subscription_price: 14,
  subscriptions_enabled: true,
  subscription_required: false,
  promo_access_enabled: false,
  same_day_enabled: true,
  booking_lead_hours: 2,
  cancellation_window_hours: 24,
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

export async function notify(base44, userId, type, title, body, link) {
  if (!userId) return;
  try {
    await base44.asServiceRole.entities.Notification.create({ user_id: userId, type, title, body, link, read: false });
  } catch (e) {
    // notifications must never break the workflow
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