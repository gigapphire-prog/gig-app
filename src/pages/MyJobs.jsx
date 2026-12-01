import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusSquare, Search, ClipboardList } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import PageHead from '@/components/gig/PageHead';
import JobCard from '@/components/gig/JobCard';
import EmptyState from '@/components/gig/EmptyState';

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active', statuses: ['posted', 'applications_received', 'worker_selected', 'booking_confirmed', 'on_the_way', 'in_progress', 'awaiting_approval', 'payment_processing'] },
  { key: 'completed', label: 'Completed', statuses: ['completed', 'paid'] },
  { key: 'cancelled', label: 'Cancelled', statuses: ['cancelled'] },
  { key: 'disputed', label: 'Disputed', statuses: ['disputed'] },
];

export default function MyJobs() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [tab, setTab] = useState('all');
  const [loading, setLoading] = useState(true);
  const isWorker = user?.account_type === 'worker' && user?.role !== 'admin';

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const query = isWorker ? { assigned_worker_id: user.id } : { customer_id: user.id };
      const page = await base44.entities.Job.filter(query, { sort: '-created_date', limit: 100 });
      setJobs(page.items || []);
      setLoading(false);
    };
    load();
  }, [user, isWorker]);

  const activeTab = TABS.find((t) => t.key === tab);
  const visible = activeTab?.statuses ? jobs.filter((j) => activeTab.statuses.includes(j.status)) : jobs;

  return (
    <div>
      <PageHead
        eyebrow={isWorker ? 'Worker bookings' : 'Customer jobs'}
        title={isWorker ? 'My bookings' : 'My jobs'}
        subtitle={isWorker ? 'Every job assigned to you, from confirmed through paid.' : 'Track posted jobs, applications and completed work in one place.'}
        actions={
          isWorker ? (
            <Link to="/available-jobs" className="inline-flex items-center gap-1.5 rounded-full bg-brand-orange px-4 py-2.5 text-[12.5px] font-semibold text-white"><Search className="h-3.5 w-3.5" /> Find work</Link>
          ) : (
            <Link to="/post-job" className="inline-flex items-center gap-1.5 rounded-full bg-brand-orange px-4 py-2.5 text-[12.5px] font-semibold text-white"><PlusSquare className="h-3.5 w-3.5" /> Post a job</Link>
          )
        }
      />

      <div className="mb-5 flex flex-wrap gap-2">
        {TABS.map((t) => {
          const count = t.statuses ? jobs.filter((j) => t.statuses.includes(j.status)).length : jobs.length;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`rounded-full px-3.5 py-2 text-[12px] font-semibold transition ${tab === t.key ? 'bg-brand-black text-white' : 'border border-black/10 bg-white text-brand-ink/60 hover:border-black/25'}`}
            >
              {t.label} <span className={tab === t.key ? 'text-white/50' : 'text-brand-ink/35'}>{count}</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => <div key={i} className="h-52 animate-pulse rounded-xl bg-white" />)}
        </div>
      ) : visible.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((job) => <JobCard key={job.id} job={job} />)}
        </div>
      ) : (
        <EmptyState
          icon={ClipboardList}
          title={isWorker ? 'No bookings in this view' : 'No jobs in this view'}
          description={isWorker ? 'Claimed and assigned jobs show up here with their schedule and status.' : 'Post a job to start receiving applications from verified workers.'}
          action={!isWorker && <Link to="/post-job" className="rounded-full bg-brand-orange px-4 py-2.5 text-[12px] font-semibold text-white">Post a job</Link>}
        />
      )}
    </div>
  );
}