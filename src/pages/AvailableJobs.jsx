import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, AlertTriangle, Briefcase, SlidersHorizontal, BadgeCheck } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import PageHead from '@/components/gig/PageHead';
import JobCard from '@/components/gig/JobCard';
import EmptyState from '@/components/gig/EmptyState';
import StatusBadge from '@/components/gig/StatusBadge';
import StateSelect from '@/components/gig/StateSelect';
import { money } from '@/lib/gig';

export default function AvailableJobs() {
  const { user } = useAuth();
  const [worker, setWorker] = useState(null);
  const [trades, setTrades] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ trade: '', zip: '', state: '', urgency: '', min_budget: '' });

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [p, t, s] = await Promise.all([
        base44.entities.WorkerProfile.filter({ user_id: user.id }),
        base44.entities.TradeCategory.filter({ active: true }, { sort: 'sort_order' }),
        base44.entities.PlatformSettings.list('-created_date', 1).catch(() => []),
      ]);
      setWorker((p.items || [])[0] || null);
      setTrades(t.items || []);
      setSettings((s.items || [])[0] || null);
    };
    load();
  }, [user]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      const res = await base44.functions.invoke('browseJobs', {
        trade: filters.trade || undefined,
        zip: filters.zip || undefined,
        state: filters.state || undefined,
        urgency: filters.urgency || undefined,
        min_budget: filters.min_budget ? Number(filters.min_budget) : undefined,
      });
      if (active) { setJobs(res.data?.jobs || []); setLoading(false); }
    };
    const t = setTimeout(load, 250);
    return () => { active = false; clearTimeout(t); };
  }, [filters]);

  const update = (key, value) => setFilters((f) => ({ ...f, [key]: value }));
  const verified = worker?.verification_status === 'approved';
  const licensedMember = ['active', 'trialing', 'promo'].includes(worker?.subscription_status || '');
  const workerPrice = Number(settings?.worker_license_price ?? 20);

  return (
    <div>
      <PageHead
        eyebrow="Available jobs"
        title="Work that matches your trade."
        subtitle="Same-day and scheduled jobs in the states you operate in. Only states and trades GIG has approved appear here."
        actions={<Link to="/applications" className="rounded-full border border-black/10 bg-white px-4 py-2.5 text-[12.5px] font-semibold">My applications</Link>}
      />

      {worker && !licensedMember && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-black/10 bg-brand-mist/60 p-4">
          <BadgeCheck className="mt-0.5 h-4 w-4 text-brand-orange" />
          <div>
            <p className="text-[12.5px] font-semibold">General labor is free. Licensed work needs a membership.</p>
            <p className="mt-0.5 text-[11.5px] leading-relaxed text-brand-ink/60">
              You can apply to general labor jobs at no cost. Licensed and regulated jobs unlock with the Worker Licensed Professional membership at {money(workerPrice)}/month after a free trial.
            </p>
            <Link to="/subscription" className="mt-1.5 inline-block text-[11.5px] font-semibold text-brand-orange">Start free trial</Link>
          </div>
        </div>
      )}

      {!verified && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <AlertTriangle className="mt-0.5 h-4 w-4 text-amber-600" />
          <div>
            <p className="text-[12.5px] font-semibold">Verification required to accept work</p>
            <p className="mt-0.5 text-[11.5px] text-brand-ink/60">You can review available jobs now. Accepting a job requires approved verification and, for regulated trades, an approved credential.</p>
            <Link to="/verification" className="mt-1.5 inline-block text-[11.5px] font-semibold text-brand-orange">Go to verification</Link>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-black/10 bg-white p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <select value={filters.trade} onChange={(e) => update('trade', e.target.value)} className="h-10 rounded-lg border border-black/10 bg-white px-3 text-[12.5px] outline-none focus:border-brand-orange">
            <option value="">All trades</option>
            {trades.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
          </select>
          <input value={filters.zip} onChange={(e) => update('zip', e.target.value)} placeholder="ZIP code" className="h-10 rounded-lg border border-black/10 px-3 text-[12.5px] outline-none focus:border-brand-orange" />
          <StateSelect value={filters.state} onChange={(v) => update('state', v)} placeholder="All states" className="!h-10 text-[12.5px]" />
          <select value={filters.urgency} onChange={(e) => update('urgency', e.target.value)} className="h-10 rounded-lg border border-black/10 bg-white px-3 text-[12.5px] outline-none focus:border-brand-orange">
            <option value="">Any timing</option>
            <option value="same_day">Same day</option>
            <option value="next_day">Tomorrow</option>
            <option value="scheduled">Scheduled</option>
            <option value="flexible">Flexible</option>
          </select>
          <input type="number" value={filters.min_budget} onChange={(e) => update('min_budget', e.target.value)} placeholder="Minimum pay" className="h-10 rounded-lg border border-black/10 px-3 text-[12.5px] outline-none focus:border-brand-orange" />
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-[11px] text-brand-ink/40"><SlidersHorizontal className="h-3 w-3" /> {jobs.length} jobs matching your filters</p>
      </div>

      <div className="mt-5">
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => <div key={i} className="h-52 animate-pulse rounded-xl bg-white" />)}
          </div>
        ) : jobs.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {jobs.map((j) => (
              <JobCard
                key={j.id}
                job={j}
                footer={
                  <Link to={`/jobs/${j.id}`} className="rounded-full bg-brand-orange px-3 py-1.5 text-[11.5px] font-semibold text-white">
                    {j.has_applied ? 'Applied' : 'View & accept'}
                  </Link>
                }
              />
            ))}
          </div>
        ) : (
          <EmptyState icon={Briefcase} title="No open jobs match those filters" description="Try widening your trade or removing the ZIP filter. New work is posted throughout the day." />
        )}
      </div>

      {worker?.verification_status && (
        <p className="mt-4 text-[11px] text-brand-ink/40">Your verification status: <StatusBadge status={worker.verification_status} /></p>
      )}
    </div>
  );
}