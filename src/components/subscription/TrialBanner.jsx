import { Link } from 'react-router-dom';
import { Sparkles, AlertTriangle } from 'lucide-react';
import { useSubscription, countdown } from '@/lib/subscription';
import { useAuth } from '@/lib/AuthContext';

export default function TrialBanner() {
  const { user } = useAuth();
  const { access, subscription, loading } = useSubscription();

  if (loading || !user || user.role === 'admin') return null;

  const isTrial = access.state === 'trial';
  const warn = ['past_due', 'trial_ended', 'cancelled'].includes(access.state);
  const tone = isTrial
    ? 'border-blue-200 bg-blue-50 text-blue-700'
    : warn
      ? 'border-amber-200 bg-amber-50 text-amber-800'
      : 'border-emerald-200 bg-emerald-50 text-emerald-700';

  const text = isTrial
    ? `Trial · ${countdown(subscription?.trial_ends_at)}`
    : access.state === 'active'
      ? (access.cancelAtPeriodEnd ? 'Ends at period end' : 'Member')
      : access.label;

  return (
    <Link to="/subscription" className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${tone}`}>
      {warn ? <AlertTriangle className="h-3 w-3" /> : <Sparkles className="h-3 w-3" />}
      <span className="whitespace-nowrap">{text}</span>
    </Link>
  );
}