import { Link } from 'react-router-dom';
import { MapPin, BadgeCheck, Briefcase, ArrowUpRight } from 'lucide-react';
import Stars from './Stars';
import { money } from '@/lib/gig';

export default function WorkerCard({ worker, footer }) {
  return (
    <div className="card-lift flex h-full flex-col rounded-xl border border-black/10 bg-white p-4">
      <div className="flex items-start gap-3">
        {worker.photo_url ? (
          <img src={worker.photo_url} alt={worker.full_name} className="h-12 w-12 rounded-full object-cover" />
        ) : (
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-black font-display text-[15px] font-bold text-white">
            {String(worker.full_name || 'G').slice(0, 1).toUpperCase()}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <Link to={`/worker/${worker.id}`} className="truncate text-[14px] font-semibold text-brand-black hover:text-brand-orange">
              {worker.full_name}
            </Link>
            {worker.verification_status === 'approved' && <BadgeCheck className="h-4 w-4 shrink-0 text-brand-orange" />}
          </div>
          <p className="mt-0.5 truncate text-[11.5px] text-brand-ink/50">{worker.headline || (worker.trades || []).join(' · ')}</p>
          <div className="mt-1"><Stars value={worker.rating} showValue count={worker.review_count} /></div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {(worker.trades || []).slice(0, 3).map((t) => (
          <span key={t} className="rounded-full bg-brand-mist px-2 py-0.5 text-[10.5px] font-medium text-brand-ink/60">{t}</span>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-brand-ink/55">
        <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {worker.city || worker.state_name || 'Location not set'}</span>
        <span className="inline-flex items-center gap-1"><Briefcase className="h-3.5 w-3.5" /> {worker.completed_jobs || 0} jobs</span>
        {worker.years_experience ? <span>{worker.years_experience} yrs exp</span> : null}
      </div>
      <div className="mt-auto flex items-end justify-between gap-3 pt-4">
        <div>
          <p className="font-display text-[17px] font-extrabold text-brand-black">
            {money(worker.hourly_rate)}<span className="text-[11px] font-medium text-brand-ink/45">/{worker.pricing_type === 'job' ? 'job' : 'hr'}</span>
          </p>
          <p className="text-[10.5px] uppercase tracking-wider text-brand-ink/40">{worker.accepts_same_day ? 'Same-day available' : 'Advance booking'}</p>
        </div>
        {footer || (
          <Link to={`/worker/${worker.id}`} className="inline-flex items-center gap-1 rounded-full bg-brand-black px-3 py-1.5 text-[11.5px] font-semibold text-white hover:bg-brand-orange">
            Profile <ArrowUpRight className="h-3 w-3" />
          </Link>
        )}
      </div>
    </div>
  );
}