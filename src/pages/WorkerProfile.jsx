import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MapPin, BadgeCheck, Briefcase, CalendarDays, ArrowLeft, ShieldCheck, Star, Activity } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import Stars from '@/components/gig/Stars';
import ReviewList from '@/components/gig/ReviewList';
import TradeIcon from '@/components/gig/TradeIcon';
import StatusBadge from '@/components/gig/StatusBadge';
import { money, formatDate, DAY_NAMES } from '@/lib/gig';

export default function WorkerProfile() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const res = await base44.functions.invoke('browseWorkers', { id });
      if (res.data?.error) { setError(res.data.error); setLoading(false); return; }
      setData(res.data);
      const r = await base44.entities.Review.filter({ reviewee_id: res.data.worker.user_id, hidden: false }, { sort: '-created_date', limit: 20 });
      setReviews(r.items || []);
    } catch (e) {
      setError('This worker profile is not available.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [id]);

  if (loading) {
    return <div className="mx-auto max-w-5xl"><div className="h-64 animate-pulse rounded-xl bg-white" /></div>;
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-md rounded-xl border border-black/10 bg-white p-8 text-center">
        <p className="font-display text-lg font-extrabold">Profile not available</p>
        <p className="mt-2 text-[12.5px] text-brand-ink/55">{error || 'This worker may still be in verification.'}</p>
        <Link to="/marketplace" className="mt-4 inline-flex rounded-full bg-brand-black px-5 py-2.5 text-[12.5px] font-semibold text-white">Back to marketplace</Link>
      </div>
    );
  }

  const { worker, availability = [], credentials = [] } = data;
  const isSelf = user?.id === worker.user_id;
  const reliability = Number(worker.reliability_score ?? 100);
  const reliabilityTier = reliability >= 90 ? ['Excellent', 'bg-emerald-50 text-emerald-700 border-emerald-200']
    : reliability >= 75 ? ['Good', 'bg-blue-50 text-blue-700 border-blue-200']
      : reliability >= 50 ? ['Watch', 'bg-amber-50 text-amber-700 border-amber-200']
        : ['At risk', 'bg-red-50 text-red-700 border-red-200'];
  const serviceStates = Array.isArray(worker.service_states) && worker.service_states.length
    ? worker.service_states
    : [worker.state].filter(Boolean);

  return (
    <div className="mx-auto max-w-5xl">
      <Link to="/marketplace" className="mb-4 inline-flex items-center gap-1.5 text-[12px] font-medium text-brand-ink/50 hover:text-brand-orange">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to marketplace
      </Link>

      <div className="overflow-hidden rounded-2xl border border-black/10 bg-white">
        <div className="h-24 bg-brand-black" />
        <div className="px-5 pb-5 sm:px-7">
          <div className="-mt-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              {worker.photo_url ? (
                <img src={worker.photo_url} alt={worker.full_name} className="h-20 w-20 rounded-2xl border-4 border-white object-cover" />
              ) : (
                <span className="flex h-20 w-20 items-center justify-center rounded-2xl border-4 border-white bg-brand-orange font-display text-2xl font-black text-white">
                  {String(worker.full_name || 'G').slice(0, 1)}
                </span>
              )}
              <div className="pb-1">
                <div className="flex items-center gap-2">
                  <h1 className="font-display text-xl font-extrabold">{worker.full_name}</h1>
                  {worker.verification_status === 'approved' && <BadgeCheck className="h-5 w-5 text-brand-orange" />}
                </div>
                <p className="text-[12.5px] text-brand-ink/55">{worker.headline || (worker.trades || []).join(' · ')}</p>
                <div className="mt-1"><Stars value={worker.rating} showValue count={worker.review_count} /></div>
              </div>
            </div>
            <div className="flex gap-2">
              {isSelf ? (
                <Link to="/worker-profile" className="rounded-full border border-black/10 px-4 py-2.5 text-[12.5px] font-semibold">Edit my profile</Link>
              ) : (
                <Link to={`/post-job?worker=${worker.id}`} className="rounded-full bg-brand-orange px-5 py-2.5 text-[12.5px] font-semibold text-white">Book this worker</Link>
              )}
            </div>
          </div>

          <div className="mt-5 grid gap-4 border-t border-black/5 pt-5 sm:grid-cols-4">
            <div><p className="text-[10.5px] uppercase tracking-wider text-brand-ink/40">Rate</p><p className="mt-1 font-display text-lg font-extrabold">{money(worker.hourly_rate)}<span className="text-[11px] font-medium text-brand-ink/45">/{worker.pricing_type === 'job' ? 'job' : 'hr'}</span></p></div>
            <div><p className="text-[10.5px] uppercase tracking-wider text-brand-ink/40">Completed jobs</p><p className="mt-1 font-display text-lg font-extrabold">{worker.completed_jobs || 0}</p></div>
            <div><p className="text-[10.5px] uppercase tracking-wider text-brand-ink/40">Experience</p><p className="mt-1 font-display text-lg font-extrabold">{worker.years_experience || 0} yrs</p></div>
            <div><p className="text-[10.5px] uppercase tracking-wider text-brand-ink/40">Service area</p><p className="mt-1 text-[13px] font-semibold">{worker.city || worker.state_name || 'Not set'} · {worker.service_radius || 25} mi</p></div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-black/5 pt-4">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-semibold ${reliabilityTier[1]}`}>
              <Activity className="h-3 w-3" /> Reliability {reliability}/100 · {reliabilityTier[0]}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-2.5 py-1 text-[10.5px] font-semibold text-brand-ink/60">
              <ShieldCheck className="h-3 w-3 text-brand-orange" /> {credentials.length} verified credential{credentials.length === 1 ? '' : 's'}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-2.5 py-1 text-[10.5px] font-semibold text-brand-ink/60">
              <MapPin className="h-3 w-3" /> Serves {serviceStates.length ? serviceStates.join(', ') : 'on request'}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.4fr_0.6fr]">
        <div className="space-y-5">
          <section className="rounded-xl border border-black/10 bg-white p-5">
            <p className="font-display text-[15px] font-extrabold">About</p>
            <p className="mt-2 text-[13px] leading-relaxed text-brand-ink/60">{worker.bio || 'This worker has not added a bio yet.'}</p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {(worker.trades || []).map((t) => (
                <span key={t} className="inline-flex items-center gap-1.5 rounded-full bg-brand-mist px-2.5 py-1 text-[11px] font-medium text-brand-ink/65"><TradeIcon trade={t} size="sm" className="h-5 w-5 rounded" /> {t}</span>
              ))}
            </div>
            {worker.skills?.length > 0 && (
              <div className="mt-3">
                <p className="text-[10.5px] uppercase tracking-wider text-brand-ink/40">Skills</p>
                <p className="mt-1 text-[12.5px] text-brand-ink/60">{worker.skills.join(' · ')}</p>
              </div>
            )}
          </section>

          <section className="rounded-xl border border-black/10 bg-white p-5">
            <p className="flex items-center gap-2 font-display text-[15px] font-extrabold"><ShieldCheck className="h-4 w-4 text-brand-orange" /> Credentials on file</p>
            <div className="mt-3 space-y-2">
              {credentials.length === 0 && <p className="text-[12px] text-brand-ink/45">No approved trade credentials listed. This worker cannot accept regulated jobs.</p>}
              {credentials.map((c) => (
                <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-black/10 px-3 py-2.5">
                  <div>
                    <p className="text-[12.5px] font-semibold capitalize">{c.credential_type} · {c.trade}</p>
                    <p className="text-[11px] text-brand-ink/50">{c.issuing_authority || 'Issuing authority on file'}{c.license_number ? ` · #${c.license_number}` : ''}{c.classification ? ` · ${c.classification}` : ''}</p>
                  </div>
                  <div className="text-right">
                    <StatusBadge status="approved" label="Approved" />
                    {c.expiration_date && <p className="mt-1 text-[10.5px] text-brand-ink/40">Expires {formatDate(c.expiration_date)}</p>}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-black/10 bg-white p-5">
            <p className="font-display text-[15px] font-extrabold">Reviews</p>
            <div className="mt-3 space-y-3">
              <ReviewList reviews={reviews} currentUserId={user?.id} canReport={isSelf} showJob onReported={load} />
            </div>
          </section>
        </div>

        <div className="space-y-4">
          <section className="rounded-xl border border-black/10 bg-white p-5">
            <p className="flex items-center gap-2 font-display text-[15px] font-extrabold"><CalendarDays className="h-4 w-4 text-brand-orange" /> Availability</p>
            <div className="mt-3 space-y-1.5">
              {availability.length === 0 && <p className="text-[12px] text-brand-ink/45">Contact the worker to confirm availability.</p>}
              {availability.map((a) => (
                <div key={a.id} className="flex justify-between text-[12px]">
                  <span className="text-brand-ink/60">{DAY_NAMES[a.day_of_week]}</span>
                  <span className="font-medium">{a.is_available ? `${a.start_time}–${a.end_time}` : 'Unavailable'}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 space-y-1 border-t border-black/5 pt-3 text-[11.5px] text-brand-ink/55">
              <p>{worker.accepts_same_day ? '✓ Accepts same-day work' : 'Advance bookings only'}</p>
              <p>{worker.accepts_advance ? '✓ Accepts advance bookings' : ''}</p>
            </div>
          </section>

          <section className="rounded-xl bg-brand-black p-5 text-white">
            <p className="eyebrow text-[9.5px] text-white/40">Ready to book</p>
            <p className="mt-2 text-[13px] leading-relaxed text-white/70">Describe the work, pick a time and send the request. Payment is handled through GIG at checkout.</p>
            <Link to={`/post-job?worker=${worker.id}`} className="mt-4 inline-flex w-full items-center justify-center rounded-full bg-brand-orange px-4 py-2.5 text-[12.5px] font-semibold text-white">
              Book {worker.full_name.split(' ')[0]}
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}