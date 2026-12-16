import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, Users, Briefcase } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PageHead from '@/components/gig/PageHead';
import WorkerCard from '@/components/gig/WorkerCard';
import JobCard from '@/components/gig/JobCard';
import EmptyState from '@/components/gig/EmptyState';
import { US_STATES } from '@/lib/states';

export default function Marketplace() {
  const [params] = useSearchParams();
  const [tab, setTab] = useState('workers');
  const [trades, setTrades] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [hiddenUnqualified, setHiddenUnqualified] = useState(0);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ trade: params.get('trade') || '', state: params.get('state') || '', q: '', zip: '', same_day: false, max_rate: '' });

  useEffect(() => {
    base44.entities.TradeCategory.filter({ active: true }, { sort: 'sort_order' }).then((page) => setTrades(page.items || []));
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      if (tab === 'workers') {
        const res = await base44.functions.invoke('browseWorkers', {
          trade: filters.trade || undefined,
          state: filters.state || undefined,
          q: filters.q || undefined,
          zip: filters.zip || undefined,
          same_day: filters.same_day || undefined,
          max_rate: filters.max_rate ? Number(filters.max_rate) : undefined,
        });
        if (active) {
          setWorkers(res.data?.workers || []);
          setHiddenUnqualified(Number(res.data?.hidden_unqualified || 0));
        }
      } else {
        const res = await base44.functions.invoke('browseJobs', {
          trade: filters.trade || undefined,
          state: filters.state || undefined,
          q: filters.q || undefined,
          zip: filters.zip || undefined,
        });
        if (active) setJobs(res.data?.jobs || []);
      }
      if (active) setLoading(false);
    };
    const t = setTimeout(load, 250);
    return () => { active = false; clearTimeout(t); };
  }, [tab, filters]);

  const update = (key, value) => setFilters((f) => ({ ...f, [key]: value }));

  return (
    <div>
      <PageHead
        eyebrow="Marketplace"
        title="Verified professionals and open work."
        subtitle="Browse workers by trade, location and availability, or see the jobs currently open across the country."
        actions={<Link to="/post-job" className="rounded-full bg-brand-orange px-4 py-2.5 text-[12.5px] font-semibold text-white">Post a job</Link>}
      />

      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => setTab('workers')} className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[12px] font-semibold ${tab === 'workers' ? 'bg-brand-black text-white' : 'border border-black/10 bg-white text-brand-ink/60'}`}>
          <Users className="h-3.5 w-3.5" /> Workers
        </button>
        <button onClick={() => setTab('jobs')} className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[12px] font-semibold ${tab === 'jobs' ? 'bg-brand-black text-white' : 'border border-black/10 bg-white text-brand-ink/60'}`}>
          <Briefcase className="h-3.5 w-3.5" /> Open jobs
        </button>
      </div>

      <div className="mt-4 rounded-xl border border-black/10 bg-white p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative sm:col-span-2 lg:col-span-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-ink/30" />
            <input value={filters.q} onChange={(e) => update('q', e.target.value)} placeholder={tab === 'workers' ? 'Search name or skill' : 'Search job title'} className="h-10 w-full rounded-lg border border-black/10 pl-9 pr-3 text-[12.5px] outline-none focus:border-brand-orange" />
          </div>
          <select value={filters.trade} onChange={(e) => update('trade', e.target.value)} className="h-10 rounded-lg border border-black/10 bg-white px-3 text-[12.5px] outline-none focus:border-brand-orange">
            <option value="">All trades</option>
            {trades.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
          </select>
          <select value={filters.state} onChange={(e) => update('state', e.target.value)} className="h-10 rounded-lg border border-black/10 bg-white px-3 text-[12.5px] outline-none focus:border-brand-orange">
            <option value="">All states</option>
            {US_STATES.map((s) => <option key={s.abbr} value={s.abbr}>{s.name}</option>)}
          </select>
          <input value={filters.zip} onChange={(e) => update('zip', e.target.value)} placeholder="ZIP code" className="h-10 rounded-lg border border-black/10 px-3 text-[12.5px] outline-none focus:border-brand-orange" />
          {tab === 'workers' ? (
            <input type="number" value={filters.max_rate} onChange={(e) => update('max_rate', e.target.value)} placeholder="Max hourly rate" className="h-10 rounded-lg border border-black/10 px-3 text-[12.5px] outline-none focus:border-brand-orange" />
          ) : (
            <div className="flex items-center gap-2 rounded-lg border border-black/10 px-3 text-[12px] text-brand-ink/55">
              <SlidersHorizontal className="h-3.5 w-3.5" /> {jobs.length} open jobs
            </div>
          )}
        </div>
        {tab === 'workers' && (
          <label className="mt-3 inline-flex items-center gap-2 text-[12px] text-brand-ink/60">
            <input type="checkbox" checked={filters.same_day} onChange={(e) => update('same_day', e.target.checked)} className="h-4 w-4 accent-[#FF6B00]" />
            Available for same-day work
          </label>
        )}
      </div>

      <div className="mt-5">
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="h-56 animate-pulse rounded-xl bg-white" />)}
          </div>
        ) : tab === 'workers' ? (
          workers.length ? (
            <div>
              {hiddenUnqualified > 0 && (
                <p className="mb-3 rounded-lg border border-black/10 bg-white px-3 py-2 text-[11.5px] leading-relaxed text-brand-ink/55">
                  {hiddenUnqualified} {hiddenUnqualified === 1 ? 'worker is' : 'workers are'} hidden because they do not hold an approved credential for {filters.trade || 'this trade'} in that state. Workers are never recommended for work they are not qualified for.
                </p>
              )}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {workers.map((w) => (
                  <WorkerCard key={w.id} worker={w} footer={
                    <Link to={`/post-job?worker=${w.id}`} className="rounded-full bg-brand-orange px-3 py-1.5 text-[11.5px] font-semibold text-white">Book</Link>
                  } />
                ))}
              </div>
            </div>
          ) : (
            <EmptyState
              icon={Users}
              title="No qualified workers match those filters"
              description={hiddenUnqualified > 0
                ? `${hiddenUnqualified} ${hiddenUnqualified === 1 ? 'worker was' : 'workers were'} excluded because they do not hold an approved credential for ${filters.trade || 'this trade'} in that state. Try another trade or state.`
                : 'Verified workers appear here after their credentials are approved. Try a different trade or clear the filters.'}
            />
          )
        ) : jobs.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {jobs.map((j) => <JobCard key={j.id} job={j} to="/available-jobs" />)}
          </div>
        ) : (
          <EmptyState icon={Briefcase} title="No open jobs right now" description="New jobs are posted throughout the day. Check back soon or post your own." />
        )}
      </div>
    </div>
  );
}