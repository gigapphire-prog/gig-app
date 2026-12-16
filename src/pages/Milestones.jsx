import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import PageHead from '@/components/gig/PageHead';
import { Loader2, Trophy, Crown, Percent, CheckCircle2, Lock } from 'lucide-react';
import { formatDate } from '@/lib/gig';

export default function Milestones() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await base44.functions.invoke('milestoneOps', {});
        setData(res.data);
      } catch (e) {
        setError(e.response?.data?.error || e.message || 'Could not load your milestone.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const target = data?.target ?? 100;
  const completed = data?.completed_jobs ?? 0;
  const progress = data?.progress ?? 0;
  const active = Boolean(data?.reward_active);
  const reward = data?.reward;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHead
        eyebrow="Rewards"
        title="Milestones"
        subtitle="Complete jobs, unlock rewards. Everything below is applied to your account automatically."
      />

      {loading ? (
        <div className="flex h-52 items-center justify-center rounded-2xl border border-black/10 bg-white">
          <Loader2 className="h-5 w-5 animate-spin text-brand-orange" />
        </div>
      ) : error ? (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-[12.5px] text-red-700">{error}</p>
      ) : (
        <div className="space-y-4">
          <section className="rounded-2xl border border-black/10 bg-white p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-orange text-white">
                  <Trophy className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-display text-[16px] font-extrabold">{target} completed jobs</p>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-brand-ink/55">
                    Two months of both memberships free and no commission on general labor.
                  </p>
                </div>
              </div>
              <span className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold ${active ? 'bg-emerald-50 text-emerald-700' : 'bg-brand-mist text-brand-ink/55'}`}>
                {active ? 'Unlocked' : 'In progress'}
              </span>
            </div>

            <div className="mt-5">
              <div className="flex items-baseline justify-between text-[12px]">
                <span className="font-semibold text-brand-black">{completed} of {target} jobs</span>
                <span className="text-brand-ink/45">{Math.max(0, target - completed)} to go</span>
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-brand-mist">
                <div className="h-full rounded-full bg-brand-orange transition-all" style={{ width: `${progress}%` }} />
              </div>
            </div>
          </section>

          <section className={`rounded-2xl border p-5 sm:p-6 ${active ? 'border-emerald-200 bg-emerald-50/50' : 'border-black/10 bg-white'}`}>
            <div className="flex items-center gap-2">
              {active ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <Lock className="h-4 w-4 text-brand-ink/40" />}
              <p className="font-display text-[15px] font-extrabold">{active ? 'Your reward is active' : 'What unlocks at the milestone'}</p>
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-brand-mist text-brand-ink/60"><Crown className="h-4 w-4" /></span>
                <div>
                  <p className="text-[13px] font-semibold">Both memberships free</p>
                  <p className="text-[11.5px] leading-relaxed text-brand-ink/55">
                    Worker and customer licensed memberships are covered for two months.
                    {active && reward?.free_until ? ` Free until ${formatDate(reward.free_until)}.` : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-brand-mist text-brand-ink/60"><Percent className="h-4 w-4" /></span>
                <div>
                  <p className="text-[13px] font-semibold">No commission on general labor</p>
                  <p className="text-[11.5px] leading-relaxed text-brand-ink/55">
                    You keep the full job amount on general labor work for two months.
                    {active && reward?.commission_free_until ? ` No commission until ${formatDate(reward.commission_free_until)}.` : ''}
                  </p>
                </div>
              </div>
            </div>

            {active && reward?.granted_at && (
              <p className="mt-4 rounded-lg bg-white px-3 py-2 text-[11.5px] text-brand-ink/55">
                Unlocked on {formatDate(reward.granted_at)} at {reward.jobs_completed || target} completed jobs.
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-black/10 bg-white p-5 sm:p-6">
            <p className="font-display text-[15px] font-extrabold">How it works</p>
            <ol className="mt-3 space-y-2 text-[12.5px] leading-relaxed text-brand-ink/60">
              <li>1. A job counts once the customer approves your completed work.</li>
              <li>2. The reward applies by itself the moment your {target}th job is approved, with no claim step.</li>
              <li>3. Commission goes back to the standard rate after the two months, and your memberships continue as normal.</li>
            </ol>
            <Link to="/available-jobs" className="mt-4 inline-flex rounded-full bg-brand-black px-4 py-2.5 text-[12px] font-semibold text-white">
              Find work
            </Link>
          </section>
        </div>
      )}
    </div>
  );
}