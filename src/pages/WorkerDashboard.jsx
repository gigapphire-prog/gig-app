import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck, Search, Wallet, Star, Briefcase, CalendarDays, ArrowRight, AlertTriangle,
  CheckCircle2, FileCheck2, Clock, TrendingUp,
} from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import PageHead from '@/components/gig/PageHead';
import StatCard from '@/components/gig/StatCard';
import JobCard from '@/components/gig/JobCard';
import EmptyState from '@/components/gig/EmptyState';
import StatusBadge from '@/components/gig/StatusBadge';
import { money, formatDate } from '@/lib/gig';

export default function WorkerDashboard() {
  const { user } = useAuth();
  const [worker, setWorker] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const p = await base44.entities.WorkerProfile.filter({ user_id: user.id });
      const profile = (p.items || [])[0] || null;
      setWorker(profile);
      const [j, a, po, opp] = await Promise.all([
        base44.entities.Job.filter({ assigned_worker_id: user.id }, { sort: '-created_date', limit: 100 }),
        profile ? base44.entities.JobApplication.filter({ worker_id: profile.id }, { sort: '-created_date', limit: 50 }) : Promise.resolve({ items: [] }),
        base44.entities.Payout.filter({ worker_id: user.id }, { sort: '-created_date', limit: 50 }),
        base44.functions.invoke('browseJobs', { urgency: 'same_day' }),
      ]);
      setJobs(j.items || []);
      setApplications(a.items || []);
      setPayouts(po.items || []);
      setOpportunities((opp.data?.jobs || []).slice(0, 3));
      setLoading(false);
    };
    load();
  }, [user]);

  const completed = jobs.filter((j) => ['completed', 'paid'].includes(j.status));
  const earnings = completed.reduce((sum, j) => sum + (Number(j.worker_earnings) || 0), 0);
  const pendingPayouts = payouts.filter((p) => ['requested', 'processing'].includes(p.status)).reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const upcoming = jobs.filter((j) => ['booking_confirmed', 'on_the_way', 'in_progress'].includes(j.status)).slice(0, 3);
  const profileFields = [worker?.headline, worker?.bio, worker?.trades?.length, worker?.hourly_rate, worker?.city, worker?.zip, worker?.years_experience];
  const completion = Math.round((profileFields.filter(Boolean).length / profileFields.length) * 100);

  return (
    <div>
      <PageHead
        eyebrow="Worker workspace"
        title={`Let's get to work${user?.full_name ? `, ${user.full_name.split(' ')[0]}` : ''}.`}
        subtitle="Your verification, availability, bookings and earnings in one place."
        actions={
          <>
            <Link to="/available-jobs" className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-4 py-2.5 text-[12.5px] font-semibold"><Search className="h-3.5 w-3.5" /> Find work</Link>
            <Link to="/earnings" className="inline-flex items-center gap-1.5 rounded-full bg-brand-orange px-4 py-2.5 text-[12.5px] font-semibold text-white"><Wallet className="h-3.5 w-3.5" /> Earnings</Link>
          </>
        }
      />

      {worker && worker.verification_status !== 'approved' && (
        <div className={`mb-5 flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center ${worker.verification_status === 'rejected' ? 'border-red-200 bg-red-50' : 'border-amber-200 bg-amber-50'}`}>
          <div className="flex items-start gap-2.5">
            <AlertTriangle className={`mt-0.5 h-4 w-4 ${worker.verification_status === 'rejected' ? 'text-red-600' : 'text-amber-600'}`} />
            <div>
              <p className="text-[12.5px] font-semibold">{worker.verification_status === 'pending' ? 'Verification under review' : worker.verification_status === 'rejected' ? 'Verification needs attention' : 'Complete your verification'}</p>
              <p className="mt-0.5 text-[11.5px] leading-relaxed text-brand-ink/60">
                {worker.verification_status === 'pending'
                  ? 'A GIG administrator is reviewing your documents. You can browse jobs but cannot accept work until approved.'
                  : 'Upload your identification and any trade licensing required for your trades before you can accept work.'}
              </p>
            </div>
          </div>
          <Link to="/verification" className="shrink-0 rounded-full bg-brand-black px-4 py-2 text-[11.5px] font-semibold text-white">Open verification</Link>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total earnings" value={money(earnings)} hint="From completed jobs" icon={Wallet} accent />
        <StatCard label="Pending payouts" value={money(pendingPayouts)} hint="Requested or processing" icon={TrendingUp} />
        <StatCard label="Rating" value={worker?.rating ? worker.rating.toFixed(1) : 'New'} hint={`${worker?.review_count || 0} reviews`} icon={Star} />
        <StatCard label="Completed jobs" value={worker?.completed_jobs || completed.length} hint="Approved by customers" icon={CheckCircle2} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="space-y-5">
          <section className="rounded-xl border border-black/10 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="font-display text-[15px] font-extrabold">Same-day opportunities</p>
              <Link to="/available-jobs" className="text-[11.5px] font-semibold text-brand-orange">All jobs</Link>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {loading && <div className="h-40 animate-pulse rounded-lg bg-brand-mist sm:col-span-2" />}
              {!loading && opportunities.length === 0 && (
                <div className="sm:col-span-2"><EmptyState compact icon={Briefcase} title="No same-day jobs right now" description="Advance bookings are still available in the marketplace." /></div>
              )}
              {opportunities.map((j) => <JobCard key={j.id} job={j} to={`/jobs/${j.id}`} />)}
            </div>
          </section>

          <section className="rounded-xl border border-black/10 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="font-display text-[15px] font-extrabold">Upcoming bookings</p>
              <Link to="/my-jobs" className="text-[11.5px] font-semibold text-brand-orange">My bookings</Link>
            </div>
            <div className="mt-3 space-y-2">
              {!loading && upcoming.length === 0 && <p className="rounded-lg bg-brand-mist/60 px-3 py-4 text-center text-[12px] text-brand-ink/45">No confirmed bookings yet. Accept a job to get on the schedule.</p>}
              {upcoming.map((j) => (
                <Link key={j.id} to={`/jobs/${j.id}`} className="flex items-center justify-between gap-3 rounded-lg border border-black/10 p-3 hover:border-brand-orange/40">
                  <div className="flex items-center gap-2.5">
                    <CalendarDays className="h-4 w-4 text-brand-orange" />
                    <div>
                      <p className="text-[12.5px] font-semibold">{j.title}</p>
                      <p className="text-[11px] text-brand-ink/50">{formatDate(j.scheduled_start || j.preferred_date, true)} · {j.city}</p>
                    </div>
                  </div>
                  <StatusBadge status={j.status} />
                </Link>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-black/10 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="font-display text-[15px] font-extrabold">My applications</p>
              <Link to="/applications" className="text-[11.5px] font-semibold text-brand-orange">View all</Link>
            </div>
            <div className="mt-3 space-y-2">
              {applications.length === 0 && <p className="text-[12px] text-brand-ink/45">No applications yet. Apply to open jobs with your quote.</p>}
              {applications.slice(0, 4).map((a) => (
                <Link key={a.id} to={`/jobs/${a.job_id}`} className="flex items-center justify-between gap-3 rounded-lg border border-black/10 p-3 hover:border-brand-orange/40">
                  <div>
                    <p className="text-[12.5px] font-semibold">{a.job_title}</p>
                    <p className="text-[11px] text-brand-ink/45">Quote {money(a.quote)} · applied {formatDate(a.created_date)}</p>
                  </div>
                  <StatusBadge status={a.status} />
                </Link>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-4">
          <section className="rounded-xl border border-black/10 bg-white p-5">
            <p className="font-display text-[15px] font-extrabold">Profile completion</p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-brand-mist">
              <div className="h-full rounded-full bg-brand-orange" style={{ width: `${completion}%` }} />
            </div>
            <p className="mt-1.5 text-[11.5px] text-brand-ink/50">{completion}% complete</p>
            <div className="mt-3 space-y-1.5 text-[11.5px] text-brand-ink/55">
              <p className={worker?.photo_url ? 'text-emerald-700' : ''}>{worker?.photo_url ? '✓' : '○'} Profile photo</p>
              <p className={worker?.trades?.length ? 'text-emerald-700' : ''}>{worker?.trades?.length ? '✓' : '○'} Trades selected</p>
              <p className={worker?.hourly_rate ? 'text-emerald-700' : ''}>{worker?.hourly_rate ? '✓' : '○'} Rate set</p>
              <p className={worker?.verification_status === 'approved' ? 'text-emerald-700' : ''}>{worker?.verification_status === 'approved' ? '✓' : '○'} Verification approved</p>
              <p className={worker?.availability_summary ? 'text-emerald-700' : ''}>{worker?.availability_summary ? '✓' : '○'} Availability set</p>
            </div>
            <Link to="/worker-profile" className="mt-4 inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand-orange">Update profile <ArrowRight className="h-3 w-3" /></Link>
          </section>

          <section className="rounded-xl bg-brand-black p-5 text-white">
            <p className="eyebrow text-[9.5px] text-white/40">Work today</p>
            <p className="mt-2 font-display text-lg font-extrabold">Same-day jobs pay through the platform.</p>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-white/50">Keep your availability current so customers can book you when they need help today.</p>
            <Link to="/availability" className="mt-4 inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand-orange">Manage availability <ArrowRight className="h-3 w-3" /></Link>
          </section>

          <section className="rounded-xl border border-black/10 bg-white p-5">
            <p className="flex items-center gap-2 font-display text-[15px] font-extrabold"><FileCheck2 className="h-4 w-4 text-brand-orange" /> Verification</p>
            <div className="mt-2"><StatusBadge status={worker?.verification_status || 'not_submitted'} /></div>
            <Link to="/verification" className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand-orange">Verification center <ArrowRight className="h-3 w-3" /></Link>
          </section>
        </div>
      </div>
    </div>
  );
}