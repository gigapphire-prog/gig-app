import { useEffect, useState } from 'react';
import { Loader2, Crown, Sparkles, CreditCard, RotateCcw, XCircle, CalendarClock, ShieldCheck } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import StatusBadge from '@/components/gig/StatusBadge';
import BillingHistory from '@/components/subscription/BillingHistory';
import { useSubscription, countdown } from '@/lib/subscription';
import { money, formatDate } from '@/lib/gig';
import { launchCheckout } from '@/lib/checkout';

export default function Subscription() {
  const { user } = useAuth();
  const { subscription, access, settings, trialUsed, loading, refresh } = useSubscription();
  const [busy, setBusy] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [showCancel, setShowCancel] = useState(false);
  const [reason, setReason] = useState('');
  const [confirmedCancel, setConfirmedCancel] = useState(null);

  const trialDays = Number(settings?.trial_days || 3);
  const ownerType = subscription?.owner_type || (user?.account_type === 'worker' ? 'worker' : 'customer');
  const price = Number(ownerType === 'worker'
    ? (settings?.worker_license_price ?? 20)
    : (settings?.subscription_price ?? 14.99));
  const trialAvailable = !trialUsed && !subscription?.trial_started_at && !subscription?.trial_used;
  const live = ['trialing', 'active', 'promo'].includes(subscription?.status);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('checkout') !== 'success' || !user) return;
    const sessionId = params.get('session_id') || '';
    setBusy('confirm');
    base44.functions.invoke('subscriptionOps', { action: 'confirm_checkout', session_id: sessionId })
      .then((res) => {
        if (res.data?.error) throw new Error(res.data.error);
        if (res.data?.pending) setNote('Payment is still processing. This page updates as soon as Stripe confirms it.');
        else setNote('Payment confirmed. Your membership is active.');
      })
      .then(() => refresh())
      .catch((err) => setNote(err.response?.data?.error || err.message || 'Checkout completed. Refresh in a moment if your status has not updated.'))
      .finally(() => setBusy(''));
    window.history.replaceState({}, '', '/subscription');
  }, [user, refresh]);

  const startTrial = async () => {
    setBusy('trial');
    setError('');
    try {
      const res = await base44.functions.invoke('subscriptionOps', { action: 'ensure_trial', owner_type: ownerType });
      if (res.data?.error) setError(res.data.error);
      else setNote(`Your ${trialDays}-day free trial is active. No card was charged.`);
      await refresh();
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Could not start the trial');
    } finally {
      setBusy('');
    }
  };

  const startCheckout = async () => {
    setBusy('checkout');
    setError('');
    try {
      await launchCheckout(async () => {
        const res = await base44.functions.invoke('create-checkout', { kind: 'subscription', owner_type: ownerType });
        if (res.data?.error) throw new Error(res.data.error);
        return res.data?.url || res.data?.redirectUrl;
      });
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Checkout is not available right now.');
    } finally {
      setBusy('');
    }
  };

  const cancel = async () => {
    setBusy('cancel');
    setError('');
    try {
      const res = await base44.functions.invoke('subscriptionOps', { action: 'cancel', reason });
      if (res.data?.error) setError(res.data.error);
      else {
        setConfirmedCancel(res.data.subscription || null);
        setShowCancel(false);
        setNote('');
      }
      await refresh();
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Could not cancel the membership');
    } finally {
      setBusy('');
    }
  };

  const reactivate = async () => {
    setBusy('reactivate');
    setError('');
    try {
      const res = await base44.functions.invoke('subscriptionOps', { action: 'reactivate' });
      if (res.data?.error) setError(res.data.error);
      else setNote('Membership reactivated. It will renew as normal.');
      await refresh();
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Could not reactivate the membership');
    } finally {
      setBusy('');
    }
  };

  if (loading) {
    return <div className="flex min-h-[50vh] items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-brand-orange" /></div>;
  }

  const endsAt = access.endsAt || subscription?.current_period_end || subscription?.trial_ends_at;
  const canceling = Boolean(subscription?.cancel_at_period_end) && live;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6">
        <p className="eyebrow text-brand-orange">Membership</p>
        <h1 className="mt-2 font-display text-[26px] font-extrabold leading-tight sm:text-[30px]">
          {ownerType === 'worker' ? 'Worker Licensed Professional' : 'Customer Licensed Services'}
        </h1>
        <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-brand-ink/55">
          {ownerType === 'worker'
            ? 'Take licensed work. '
            : 'Post and book licensed services. '}
          {trialDays}-day free trial, then {money(price)} per month. General labor is always free and never needs a membership.
        </p>
      </div>

      {note && <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-800">{note}</p>}
      {error && <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}

      <section className="overflow-hidden rounded-2xl border border-black/10 bg-white">
        <div className="flex flex-wrap items-start justify-between gap-3 bg-brand-black px-5 py-5 text-white">
          <div>
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-white/45">Current plan</p>
            <p className="mt-1 flex items-center gap-2 font-display text-[18px] font-extrabold">
              <Crown className="h-4 w-4 text-brand-orange" /> {subscription?.plan || (ownerType === 'worker' ? 'Worker Licensed Professional' : 'Customer Licensed Services')}
            </p>
            <p className="mt-1 text-[12px] text-white/55">{money(subscription?.price || price)} per month</p>
          </div>
          <StatusBadge status={subscription?.status || 'none'} label={access.label} className="border-white/20 bg-white/10 text-white" />
        </div>

        <div className="px-5 py-5">
          <p className="text-[13px] leading-relaxed text-brand-ink/70">{access.message}</p>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-black/10 p-3">
              <p className="text-[10.5px] font-semibold uppercase tracking-wider text-brand-ink/40">
                {access.state === 'trial' ? 'Trial ends' : 'Next billing date'}
              </p>
              <p className="mt-1 text-[13px] font-semibold">{endsAt ? formatDate(endsAt) : '—'}</p>
            </div>
            <div className="rounded-xl border border-black/10 p-3">
              <p className="text-[10.5px] font-semibold uppercase tracking-wider text-brand-ink/40">
                {access.state === 'trial' ? 'Time remaining' : 'Access until'}
              </p>
              <p className="mt-1 text-[13px] font-semibold">
                {access.state === 'trial' ? countdown(subscription?.trial_ends_at) : (endsAt ? formatDate(endsAt) : '—')}
              </p>
            </div>
            <div className="rounded-xl border border-black/10 p-3">
              <p className="text-[10.5px] font-semibold uppercase tracking-wider text-brand-ink/40">Auto-renew</p>
              <p className="mt-1 text-[13px] font-semibold">{canceling ? 'Cancelled' : live ? 'On' : 'Off'}</p>
            </div>
          </div>

          {confirmedCancel && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <p className="flex items-center gap-2 text-[13px] font-semibold text-emerald-900">
                <ShieldCheck className="h-4 w-4" /> Cancellation confirmed
              </p>
              <p className="mt-1 text-[12px] leading-relaxed text-emerald-800">
                Cancelled {formatDate(confirmedCancel.cancelled_at, true)}.
                {confirmedCancel.trial_ends_at && confirmedCancel.status === 'trialing'
                  ? ` You keep access until your trial ends on ${formatDate(confirmedCancel.trial_ends_at)}.`
                  : confirmedCancel.current_period_end
                    ? ` You keep access until ${formatDate(confirmedCancel.current_period_end)}.`
                    : ' No further charges will be made.'}{' '}
                No further charges will be made.
              </p>
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {trialAvailable && !live && (
              <button onClick={startTrial} disabled={Boolean(busy)} className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-5 py-2.5 text-[12.5px] font-semibold text-white disabled:opacity-60">
                {busy === 'trial' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                Start {trialDays}-day free trial
              </button>
            )}
            {!canceling && (!live || access.state === 'past_due' || access.state === 'trial_ended') && (
              <button onClick={startCheckout} disabled={Boolean(busy)} className="inline-flex items-center gap-2 rounded-full bg-brand-black px-5 py-2.5 text-[12.5px] font-semibold text-white disabled:opacity-60">
                {busy === 'checkout' ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                {access.state === 'past_due' || access.state === 'trial_ended' ? 'Update payment method' : `Subscribe · ${money(price)}/mo`}
              </button>
            )}
            {live && !canceling && (
              <button onClick={() => setShowCancel(true)} disabled={Boolean(busy)} className="inline-flex items-center gap-2 rounded-full border border-black/15 px-5 py-2.5 text-[12.5px] font-semibold disabled:opacity-60">
                <XCircle className="h-4 w-4" /> Cancel membership
              </button>
            )}
            {canceling && (
              <button onClick={reactivate} disabled={Boolean(busy)} className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-5 py-2.5 text-[12.5px] font-semibold text-white disabled:opacity-60">
                {busy === 'reactivate' ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
                Reactivate membership
              </button>
            )}
          </div>

          {showCancel && (
            <div className="mt-4 rounded-xl border border-black/10 bg-brand-mist/60 p-4">
              <p className="text-[13px] font-semibold">Cancel your membership?</p>
              <p className="mt-1 text-[12px] leading-relaxed text-brand-ink/60">
                You keep access until the end of your current {subscription?.status === 'trialing' ? 'trial' : 'billing period'}
                {endsAt ? ` (${formatDate(endsAt)})` : ''}. No further renewal charges will be made. Your account and history are kept.
              </p>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={2}
                placeholder="Reason (optional)"
                className="mt-3 w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-[12.5px] outline-none focus:border-brand-orange"
              />
              <div className="mt-3 flex flex-wrap gap-2">
                <button onClick={cancel} disabled={busy === 'cancel'} className="inline-flex items-center gap-2 rounded-full bg-brand-black px-4 py-2 text-[12px] font-semibold text-white disabled:opacity-60">
                  {busy === 'cancel' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} Confirm cancellation
                </button>
                <button onClick={() => setShowCancel(false)} className="rounded-full border border-black/15 px-4 py-2 text-[12px] font-semibold">Keep membership</button>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="mt-5 rounded-2xl border border-black/10 bg-white p-5">
        <p className="flex items-center gap-2 font-display text-[15px] font-extrabold">
          <CalendarClock className="h-4 w-4 text-brand-orange" /> How the plan works
        </p>
        <ul className="mt-3 space-y-2 text-[12.5px] leading-relaxed text-brand-ink/65">
          <li>· {trialDays} days free. No payment is taken during the trial.</li>
          <li>· After the trial, {money(price)} is charged monthly until you cancel.</li>
          <li>· Cancel any time: access continues to the end of the period you already have, and no renewal is charged.</li>
          <li>· If a payment fails, features pause but your account, jobs and history are kept until you update your card.</li>
          <li>· Cancellations and renewals follow the subscription rules for your state. Card details are handled by the payment provider and never stored in GIG.</li>
        </ul>
      </section>

      <BillingHistory userId={user?.id} />
    </div>
  );
}