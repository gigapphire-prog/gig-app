// One welcome notification per account, written when onboarding finishes so the
// next steps match the account type the person actually chose.
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.78';

const arr = (value) => (Array.isArray(value) ? value : (value?.items || []));

const COPY = {
  worker: {
    title: 'Welcome to GIG',
    body: 'Your worker account is ready. Next: add your trades and the states you work in, upload your license for each trade, then submit for verification. Verified workers appear in hirer searches and can accept work in approved states.',
    link: '/worker-profile',
  },
  customer: {
    title: 'Welcome to GIG',
    body: 'Your hirer account is ready. Next: post your first job with the trade, location and budget, compare qualified workers, then confirm a booking. General labor is free to post and book.',
    link: '/post-job',
  },
};

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const ownerType = user.account_type === 'worker' ? 'worker' : 'customer';
    const existing = arr(await base44.asServiceRole.entities.Notification.filter({ user_id: user.id, type: 'welcome' }));
    if (existing.length) return Response.json({ ok: true, created: false, already_sent: true });

    const copy = COPY[ownerType];
    const created = await base44.asServiceRole.entities.Notification.create({
      user_id: user.id,
      type: 'welcome',
      title: copy.title,
      body: copy.body,
      link: copy.link,
      read: false,
    });

    return Response.json({ ok: true, created: true, owner_type: ownerType, id: created.id });
  } catch (error) {
    console.error('welcomeUser failed', error?.message);
    if (error.status === 429) {
      const { headers } = error.originalError?.response ?? error.response ?? error;
      return Response.json({ error: error.message }, { status: 429, headers: { 'Retry-After': headers?.get?.('retry-after') ?? '60' } });
    }
    return Response.json({ error: error.message }, { status: 500 });
  }
}