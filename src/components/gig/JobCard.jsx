import { Link } from 'react-router-dom';
import { MapPin, Clock, CalendarDays, ArrowUpRight } from 'lucide-react';
import TradeIcon from './TradeIcon';
import StatusBadge from './StatusBadge';
import { money, formatDate, URGENCY_LABELS } from '@/lib/gig';

export default function JobCard({ job, to, footer, showStatus = true }) {
  const path = to || `/jobs/${job.id}`;
  return (
    <div className="card-lift flex h-full flex-col rounded-xl border border-black/10 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <TradeIcon trade={job.trade} size="sm" />
          <div className="min-w-0">
            <Link to={path} className="block truncate text-[13.5px] font-semibold text-brand-black hover:text-brand-orange">
              {job.title}
            </Link>
            <p className="mt-0.5 text-[11.5px] text-brand-ink/50">{job.trade}</p>
          </div>
        </div>
        {showStatus && <StatusBadge status={job.status} />}
      </div>
      <p className="mt-3 line-clamp-2 text-[12px] leading-relaxed text-brand-ink/55">{job.description}</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] text-brand-ink/55">
        <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {[job.city, job.state].filter(Boolean).join(', ') || job.zip || 'Location'}</span>
        <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" /> {job.preferred_date ? formatDate(job.preferred_date) : 'Flexible'}</span>
        <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {job.duration_hours ? `${job.duration_hours} hrs` : 'TBD'}</span>
      </div>
      <div className="mt-auto flex items-end justify-between gap-3 pt-4">
        <div>
          <p className="font-display text-[17px] font-extrabold text-brand-black">{money(job.quoted_amount || job.budget)}</p>
          <p className="text-[10.5px] uppercase tracking-wider text-brand-ink/40">
            {URGENCY_LABELS[job.urgency] || 'Scheduled'} · {job.booking_mode === 'post_job' ? 'Open to applicants' : job.booking_mode === 'direct' ? 'Direct booking' : 'Find a worker'}
          </p>
        </div>
        {footer || (
          <Link to={path} className="inline-flex items-center gap-1 rounded-full border border-black/10 px-3 py-1.5 text-[11.5px] font-semibold text-brand-black hover:border-brand-orange hover:text-brand-orange">
            View <ArrowUpRight className="h-3 w-3" />
          </Link>
        )}
      </div>
    </div>
  );
}