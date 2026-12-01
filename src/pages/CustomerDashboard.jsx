import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PlusSquare, Search, MessageSquare, Wallet, ArrowRight, CalendarDays, ClipboardList,
  CheckCircle2, Clock, Briefcase, Megaphone,
} from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import PageHead from '@/components/gig/PageHead';
import StatCard from '@/components/gig/StatCard';
import JobCard from '@/components/gig/JobCard';
import EmptyState from '@/components/gig/EmptyState';
import StatusBadge from '@/components/gig/StatusBadge';
import { money, formatDate } from '@/lib/gig';

const ACTIVE = ['posted', 'applications_received', 'worker_selected', 'booking_confirmed', 'on_the_way', 'in_progress', 'awaiting_approval', 'payment_processing'];

export default function CustomerDashboard() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [j, b, p, s] = await Promise.all([
        base44.entities.Job.filter({ customer_id: user.id }, { sort: '-created_date', limit: 100 }),
        base44.entities.Booking.filter({ customer_id: user.id }, { sort: 'scheduled_start', limit: 50 }),
        base44.entities.Payment.filter({ customer_id: user.id }, { sort: '-created_date', limit: 50 }),
        base44.entities.PlatformSettings.list('-created_date', 1),
      ]);
      setJobs(j.items || []);
      setBookings(b.items || []);
      setPayments(p.items || []);
      setSettings((s.items || [])[0] || null);
      setLoading(false);
    };
    load();
  }, [user]);

  const active = jobs.filter((j) => ACTIVE.includes(j.status));
  const completed = jobs.filter((j) => ['completed', 'paid'].includes(j.status));
  const upcoming = bookings.filter((b) => b.status === 'confirmed').slice(0, 3);
  const spent = payments.filter((p) => p.status === 'succeeded').reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  return (
    <div>
      <PageHead
        eyebrow="Customer workspace"
        title={`Welcome${user?.full_name ? `, ${user.full_name.split(' ')[0]}` : ''}.`}
        subtitle="Post work, compare verified professionals and keep every booking in one place."
        actions={
          <>
            <Link to="/marketplace" className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-4 py-2.5 text-[12.5px] font-semibold">
              <Search className="h-3.5 w-3.5" /> Find a professional
            </Link>
            <Link to="/post-job" className="inline-flex items-center gap-1.5 rounded-full bg-brand-orange px-4 py-2.5 text-[12.5px] font-semibold text-white">
              <PlusSquare className="h-3.5 w-3.5" /> Post a job
            </Link>
          </>
        }
      />

      {settings?.announcement && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-brand-orange/25 bg-orange-50/60 px-4 py-3">
          <Megaphone className="mt-0.5 h-4 w-4 text-brand-orange" />
          <p className="text-[12.5px] leading-relaxed text-brand-ink/70">{settings.announcement}</p>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Active jobs" value={active.length} hint="In progress or awaiting a worker" icon={ClipboardList} accent />
        <StatCard label="Completed" value={completed.length} hint="Approved and closed out" icon={CheckCircle2} />
        <StatCard label="Upcoming bookings" value={upcoming.length} hint="Confirmed on your calendar" icon={CalendarDays} />
        <StatCard label="Total paid" value={money(spent)} hint="Successful job payments" icon={Wallet} />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="rounded-xl border border-black/10 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="font-display text-[15px] font-extrabold">Upcoming bookings</p>
            <Link to="/my-jobs" className="text-[11.5px] font-semibold text-brand-orange">All jobs</Link>
          </div>
          <div className="mt-4 space-y-3">
            {loading && <div className="h-20 animate-pulse rounded-lg bg-brand-mist" />}
            {!loading && upcoming.length === 0 && (
              <EmptyState compact icon={CalendarDays} title="No confirmed bookings yet" description="Post a job and select a verified worker to get on the schedule." action={<Link to="/post-job" className="text-[12px] font-semibold text-brand-orange">Post a job</Link>} />
            )}
            {upcoming.map((b) => (
              <Link key={b.id} to={`/jobs/${b.job_id}`} className="flex items-center justify-between gap-3 rounded-lg border border-black/10 p-3 hover:border-brand-orange/40">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold">{b.job_title || 'Booked job'}</p>
                  <p className="mt-0.5 text-[11.5px] text-brand-ink/50">{formatDate(b.scheduled_start, true)}</p>
                </div>
                <StatusBadge status={b.status} />
              </Link>
            ))}
          </div>

          <div className="mt-6 flex items-center justify-between">
            <p className="font-display text-[15px] font-extrabold">Active jobs</p>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {active.slice(0, 4).map((job) => <JobCard key={job.id} job={job} />)}
            {!loading && active.length === 0 && (
              <div className="sm:col-span-2">
                <EmptyState compact icon={Briefcase} title="Nothing active right now" description="Your posted jobs will appear here as workers apply and get assigned." />
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-black/10 bg-white p-5">
            <p className="font-display text-[15px] font-extrabold">Quick actions</p>
            <div className="mt-3 space-y-2">
              {[
                { label: 'Post a new job', to: '/post-job', icon: PlusSquare },
                { label: 'Browse verified workers', to: '/marketplace', icon: Search },
                { label: 'Messages', to: '/messages', icon: MessageSquare },
                { label: 'Payments & history', to: '/payments', icon: Wallet },
              ].map((a) => {
                const Icon = a.icon;
                return (
                  <Link key={a.to} to={a.to} className="flex items-center gap-2.5 rounded-lg border border-black/10 px-3 py-2.5 text-[12.5px] font-medium hover:border-brand-orange/40 hover:text-brand-orange">
                    <Icon className="h-4 w-4" /> {a.label}
                    <ArrowRight className="ml-auto h-3.5 w-3.5 text-brand-ink/30" />
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl bg-brand-black p-5 text-white">
            <p className="eyebrow text-[9.5px] text-white/40">Recent payment</p>
            {payments.length ? (
              <>
                <p className="mt-2 font-display text-xl font-extrabold">{money(payments[0].amount)}</p>
                <p className="mt-1 text-[11.5px] text-white/50">{payments[0].job_title || 'Job payment'} · {formatDate(payments[0].created_date)}</p>
                <div className="mt-2"><StatusBadge status={payments[0].status} /></div>
              </>
            ) : (
              <p className="mt-2 text-[12.5px] leading-relaxed text-white/55">No payments yet. Job payments are processed through Base44 Payments at checkout.</p>
            )}
            <Link to="/payments" className="mt-4 inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand-orange">Payment history <ArrowRight className="h-3 w-3" /></Link>
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-black/10 bg-white p-5">
        <div className="flex items-center justify-between">
          <p className="font-display text-[15px] font-extrabold">Recent jobs</p>
          <Link to="/my-jobs" className="text-[11.5px] font-semibold text-brand-orange">View all</Link>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left">
            <thead>
              <tr className="border-b border-black/10 text-[10.5px] uppercase tracking-wider text-brand-ink/40">
                <th className="pb-2 font-semibold">Job</th>
                <th className="pb-2 font-semibold">Trade</th>
                <th className="pb-2 font-semibold">Worker</th>
                <th className="pb-2 font-semibold">Amount</th>
                <th className="pb-2 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {jobs.slice(0, 6).map((job) => (
                <tr key={job.id} className="border-b border-black/5 text-[12.5px] last:border-0">
                  <td className="py-2.5"><Link to={`/jobs/${job.id}`} className="font-semibold hover:text-brand-orange">{job.title}</Link></td>
                  <td className="py-2.5 text-brand-ink/55">{job.trade}</td>
                  <td className="py-2.5 text-brand-ink/55">{job.assigned_worker_name || '—'}</td>
                  <td className="py-2.5 font-semibold">{money(job.quoted_amount || job.budget)}</td>
                  <td className="py-2.5"><StatusBadge status={job.status} /></td>
                </tr>
              ))}
              {!loading && jobs.length === 0 && (
                <tr><td colSpan={5} className="py-8 text-center text-[12.5px] text-brand-ink/40">No jobs yet. Post your first job to get started.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}