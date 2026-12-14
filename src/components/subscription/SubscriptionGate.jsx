import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Lock, Check, Sparkles } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { useSubscription } from '@/lib/subscription';
import { money } from '@/lib/gig';

const PERKS = [
  'Licensed and regulated services',
  'Post, book and accept licensed work',
  'General labor stays free without a membership',
  'Cancel any time from your membership page',
];

export default function SubscriptionGate({ children }) {
  const { user } = useAuth();
  const { access, settings, subscription, trialUsed, loading, refresh } = useSubscription();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const ownerType = subscription?.owner_type || (user?.account_type === 'worker' ? 'worker' : 'customer');
  const price = Number(ownerType === 'worker'
    ? (settings?.worker_license_price ?? 20)
    : (settings?.subscription_price ?? 14.99));
  const trialDays = Number(settings?.trial_days || 3);
  const trialAvailable = !trialUsed && !subscription?.trial_started_at && !subscription?.trial_used;

  const startTrial = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await base44.functions.invoke('subscriptionOps', {
        action: 'ensure_trial',
        owner_type: ownerType,
      });
      if (res.data?.error) setError(res.data.error);
      await refresh();
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Could not start the trial');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand-orange" />
      </div>
    );
  }

  if (access.allowed) return children;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="overflow-hidden rounded-2xl border border-black/10 bg-white">
        <div className="bg-brand-black px-6 py-6 text-white">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider text-brand-orange">
            <Lock className="h-3 w-3" /> Membership required
          </span>
          <h1 className="mt-3 font-display text-[24px] font-extrabold leading-tight">{access.label}</h1>
          <p className="mt-2 max-w-md text-[12.5px] leading-relaxed text-white/60">{access.message}</p>
        </div>
        <div className="px-6 py-6">
          <p className="text-[12px] font-semibold uppercase tracking-wider text-brand-ink/40">GIG membership</p>
          <p className="mt-1 font-display text-[30px] font-extrabold leading-none">
            {money(price)}<span className="text-[13px] font-semibold text-brand-ink/50">/month</span>
          </p>
          <p className="mt-1 text-[12px] text-brand-ink/55">
            {trialDays}-day free trial, then {money(price)} monthly. Cancel any time.
          </p>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {PERKS.map((perk) => (
              <li key={perk} className="flex items-start gap-2 text-[12.5px] text-brand-ink/70">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-orange" /> {perk}
              </li>
            ))}
          </ul>
          {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {trialAvailable && (
              <button
                onClick={startTrial}
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-5 py-2.5 text-[12.5px] font-semibold text-white disabled:opacity-60"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                Start {trialDays}-day free trial
              </button>
            )}
            <Link to="/subscription" className="inline-flex items-center gap-2 rounded-full border border-black/15 px-5 py-2.5 text-[12.5px] font-semibold">
              Manage membership
            </Link>
          </div>
          <p className="mt-4 text-[11px] leading-relaxed text-brand-ink/40">
            Your account, jobs and history stay safe while your membership is inactive.
          </p>
        </div>
      </div>
    </div>
  );
}