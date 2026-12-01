import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileCheck2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import PageHead from '@/components/gig/PageHead';
import StatusBadge from '@/components/gig/StatusBadge';
import EmptyState from '@/components/gig/EmptyState';
import { money, formatDate } from '@/lib/gig';

export default function Applications() {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const p = await base44.entities.WorkerProfile.filter({ user_id: user.id });
      const profile = (p.items || [])[0];
      if (profile) {
        const page = await base44.entities.JobApplication.filter({ worker_id: profile.id }, { sort: '-created_date', limit: 100 });
        setApplications(page.items || []);
      }
      setLoading(false);
    };
    load();
  }, [user]);

  const withdraw = async (id) => {
    await base44.entities.JobApplication.update(id, { status: 'withdrawn' });
    setApplications((prev) => prev.map((a) => (a.id === id ? { ...a, status: 'withdrawn' } : a)));
  };

  return (
    <div>
      <PageHead eyebrow="Applications" title="Your applications" subtitle="Track quotes you've submitted and see when a customer selects you." actions={<Link to="/available-jobs" className="rounded-full bg-brand-orange px-4 py-2.5 text-[12.5px] font-semibold text-white">Find work</Link>} />

      {loading ? (
        <div className="h-40 animate-pulse rounded-xl bg-white" />
      ) : applications.length === 0 ? (
        <EmptyState icon={FileCheck2} title="No applications yet" description="Apply to open jobs with a short message and your quote. Customers compare applicants before selecting." action={<Link to="/available-jobs" className="rounded-full bg-brand-orange px-4 py-2.5 text-[12px] font-semibold text-white">Browse jobs</Link>} />
      ) : (
        <div className="overflow-hidden rounded-xl border border-black/10 bg-white">
          {applications.map((a) => (
            <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-black/5 px-4 py-3 last:border-0">
              <div className="min-w-0">
                <Link to={`/jobs/${a.job_id}`} className="text-[13px] font-semibold hover:text-brand-orange">{a.job_title || 'Job'}</Link>
                <p className="mt-0.5 text-[11.5px] text-brand-ink/50">Quote {money(a.quote)} · applied {formatDate(a.created_date)}</p>
                {a.message && <p className="mt-1 max-w-[520px] truncate text-[11px] text-brand-ink/45">{a.message}</p>}
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={a.status} />
                {a.status === 'pending' && (
                  <button onClick={() => withdraw(a.id)} className="rounded-full border border-black/10 px-3 py-1.5 text-[11px] font-semibold text-brand-ink/60">Withdraw</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}