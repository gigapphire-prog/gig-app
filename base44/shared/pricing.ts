// Service classification and the pricing that follows from it.
// General labor is free for workers and customers; GIG takes a 10% commission on completed work.
// Licensed and restricted services need the paid membership for the role doing the hiring or the work.
import { isEnded } from './subscriptions.ts';
import { activeMilestoneReward } from './milestones.ts';

export const SERVICE_CLASS = {
  general_labor: { label: 'General labor', requires_membership: false },
  licensed: { label: 'Licensed service', requires_membership: true },
  restricted: { label: 'Restricted service', requires_membership: true },
};

const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));

export function requiresMembership(serviceClass) {
  return serviceClass === 'licensed' || serviceClass === 'restricted';
}

// General labor always carries GIG's commission; licensed work carries none beyond the membership.
// A worker inside a milestone reward window pays no commission on general labor.
export function commissionRateForClass(settings, serviceClass, rewardActive = false) {
  if (requiresMembership(serviceClass)) return Number(settings?.licensed_commission_rate ?? 0);
  if (rewardActive) return 0;
  return Number(settings?.general_labor_commission_rate ?? 10);
}

export async function serviceClassFor(base44, tradeName) {
  if (!tradeName) return 'general_labor';
  const rows = await base44.asServiceRole.entities.TradeCategory.filter({ name: tradeName });
  const category = arr(rows)[0];
  if (category && ['general_labor', 'licensed', 'restricted'].includes(category.service_class)) {
    return category.service_class;
  }
  return category?.requires_license ? 'licensed' : 'general_labor';
}

// A live membership for this exact role: worker and customer plans are separate records.
export async function membershipFor(base44, userId, ownerType) {
  if (!userId) return null;
  const rows = arr(await base44.asServiceRole.entities.Subscription.filter({ user_id: userId }));
  return rows.find((s) => s.owner_type === ownerType
    && ['trialing', 'active', 'promo'].includes(s.status)
    && !isEnded(s)) || null;
}

export async function membershipCheck(base44, userId, ownerType, settings) {
  const subscription = await membershipFor(base44, userId, ownerType);
  if (subscription) return { allowed: true, subscription };
  // The 100-job milestone covers both memberships for its reward window.
  const reward = await activeMilestoneReward(base44, userId);
  if (reward) return { allowed: true, subscription: null, reward: true };
  const price = ownerType === 'worker'
    ? Number(settings?.worker_license_price ?? 20)
    : Number(settings?.subscription_price ?? 14.99);
  return {
    allowed: false,
    subscription: null,
    price,
    message: ownerType === 'worker'
      ? `Licensed services require the Worker Licensed Professional membership at $${price.toFixed(2)}/month after a free trial. General labor stays free.`
      : `Posting or booking licensed services requires the Customer Licensed Services membership at $${price.toFixed(2)}/month after a free trial. General labor stays free.`,
  };
}