import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, AlertTriangle, ShieldCheck, Gavel, FileWarning } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import PageHead from '@/components/gig/PageHead';
import StatusBadge from '@/components/gig/StatusBadge';
import EmptyState from '@/components/gig/EmptyState';
import CredentialExpiry from '@/components/gig/CredentialExpiry';
import { formatDate } from '@/lib/gig';

const arr = (x) => (Array.isArray(x) ? x : (x?.items || []));
const TIER_STYLE = {
  excellent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  reliable: 'bg-blue-50 text-blue-700 border-blue-200',
  watch: 'bg-amber-50 text-amber-700 border-amber-200',
  at_risk: 'bg-red-50 text-red-700 border-red-200',
};
const COUNTERS = [
  ['jobs_accepted', 'Jobs accepted'],
  ['completed_jobs', 'Jobs completed'],
  ['last_minute_cancellations', 'Late cancellations'],
  ['no_shows', 'No-shows'],
  ['late_arrivals', 'Late arrivals'],
  ['complaints_count', 'Customer reports'],
  ['warnings_count', 'Warnings'],
  ['violations_count', 'Violations'],
];

export default function Reliability() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [disputing, setDisputing] = useState('');
  const [reasons, setReasons] = useState({});
  const [busy, setBusy] = useState('');

  const load = async () => {
    const res = await base44.functions.invoke('reliabilityOps', { action: 'my_reliability' });
    if (res.data?.error) setError(res.data.error);
    else setData(res.data);
    setLoading(false);
  };

  useEffect(() => { if (user) load(); }, [user]);

  const dispute = async (penalty) => {
    const reason = (reasons[penalty.id] || '').trim();
    if (reason.length < 5) {
      setError('Describe why you are disputing this penalty');
      return;
    }
    setBusy(penalty.id);
    setError('');
    setMessage('');
    try {
      const res = await base44.functions.invoke('reliabilityOps', { action: 'dispute_penalty', penalty_id: penalty.id, reason });
      if (res.data?.error) throw new Error(res.data.error);
      setMessage('Dispute submitted. GIG reviews disputes and records the outcome.');
      setDisputing('');
      await load();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setBusy('');
    }
  };

  if (loading) return <div className="h-64 animate-pulse rounded-xl bg-white" />;
  if (!data) return <EmptyState icon={Activity} title="Reliability is available to workers" description="Create a worker profile to see your reliability record." action={<Link to="/worker-profile" className="rounded-full bg-brand-black px-4 py-2 text-[12px] font-semibold text-white">Create worker profile</Link>} />;

  const { profile, events, penalties, credentials } = data;
  const tier = profile.tier || {};
  const restricted = profile.booking_restricted_until && new Date(profile.booking_restricted_until) > new Date();
  const insurance = credentials.filter((c) => c.credential_type === 'insurance');

  return (
    <div>
      <PageHead eyebrow="Reliability" title="Your reliability record" subtitle="Completed work, punctuality and customer reports build this score. Penalties can be disputed here." />

      {(message || error) && (
        <div className="mb-4 space-y-2">
          {message && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">{message}</p>}
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}
        </div>
      )}

      {restricted && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="flex items-center gap-2 text-[12.5px] font-semibold text-red-800"><AlertTriangle className="h-4 w-4" /> New bookings are paused</p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-red-700">
            {profile.restriction_reason || 'Your reliability score is under review.'} Paused until {formatDate(profile.booking_restricted_until)}. You can dispute a penalty below or contact support for review.
          </p>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
        <section className="rounded-xl border border-black/10 bg-white p-5">
          <p className="eyebrow text-[9.5px] text-brand-ink/40">Score</p>
          <div className="mt-3 flex items-end gap-3">
            <p className="font-display text-[46px] font-black leading-none">{profile.reliability_score}</p>
            <span className={`mb-1 rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold ${TIER_STYLE[tier.key] || TIER_STYLE.reliable}`}>{tier.label}</span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-brand-mist">
            <div className={`h-full rounded-full ${profile.reliability_score >= 75 ? 'bg-emerald-500' : profile.reliability_score >= 60 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${profile.reliability_score}%` }} />
          </div>
          <p className="mt-2 text-[11.5px] text-brand-ink/55">{tier.note}</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {COUNTERS.map(([key, label]) => (
              <div key={key} className="rounded-lg bg-brand-mist/60 px-2.5 py-2">
                <p className="text-[10px] uppercase tracking-wider text-brand-ink/40">{label}</p>
                <p className="text-[14px] font-semibold">{profile[key] ?? 0}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-black/10 bg-white p-5">
          <p className="flex items-center gap-2 font-display text-[15px] font-extrabold"><ShieldCheck className="h-4 w-4 text-brand-orange" /> Documentation</p>
          <p className="mt-1 text-[11px] text-brand-ink/45">Expired documents flag your account and restrict regulated work.</p>
          <div className="mt-3 space-y-2">
            {credentials.length === 0 && <p className="text-[12px] text-brand-ink/45">No documents on file yet.</p>}
            {credentials.map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-2 rounded-lg border border-black/10 px-3 py-2">
                <div>
                  <p className="text-[12px] font-semibold capitalize">{c.credential_type} · {c.trade}</p>
                  <p className="text-[10.5px] text-brand-ink/45">
                    {c.insurer_name ? `${c.insurer_name} · ` : ''}{c.policy_number ? `policy ${c.policy_number} · ` : ''}
                    {c.expiration_date ? `expires ${formatDate(c.expiration_date)}` : 'no expiry recorded'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <CredentialExpiry date={c.expiration_date} />
                  <StatusBadge status={c.status} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link to="/verification" className="rounded-full bg-brand-black px-3.5 py-2 text-[11px] font-semibold text-white">Upload or update documents</Link>
            <Link to="/agreements" className="rounded-full border border-black/15 px-3.5 py-2 text-[11px] font-semibold">Review agreements</Link>
          </div>
          {insurance.length === 0 && (
            <p className="mt-3 flex items-start gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
              <FileWarning className="mt-0.5 h-3.5 w-3.5 shrink-0" /> No insurance on file. Upload a certificate where your trade or state requires it.
            </p>
          )}
        </section>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-xl border border-black/10 bg-white p-5">
          <p className="flex items-center gap-2 font-display text-[15px] font-extrabold"><Gavel className="h-4 w-4 text-brand-orange" /> Penalties</p>
          <div className="mt-3 space-y-2">
            {penalties.length === 0 && <p className="text-[12px] text-brand-ink/45">No penalties on record.</p>}
            {penalties.map((p) => (
              <div key={p.id} className="rounded-lg border border-black/10 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[12.5px] font-semibold capitalize">{String(p.penalty_type).replace(/_/g, ' ')}{Number(p.points) > 0 ? ` · ${p.points} pts` : ''}</p>
                  <StatusBadge status={p.status} />
                </div>
                <p className="mt-1 text-[11.5px] text-brand-ink/60">{p.reason}</p>
                <p className="mt-0.5 text-[10.5px] text-brand-ink/40">{formatDate(p.created_date)}{p.job_title ? ` · ${p.job_title}` : ''}{p.review_notes ? ` · review: ${p.review_notes}` : ''}</p>
                {!['waived', 'disputed'].includes(p.status) && (
                  disputing === p.id ? (
                    <div className="mt-2 flex flex-wrap items-end gap-2">
                      <input value={reasons[p.id] || ''} onChange={(e) => setReasons({ ...reasons, [p.id]: e.target.value })} placeholder="Why is this penalty wrong?" className="h-9 flex-1 rounded-lg border border-black/10 px-2 text-[11.5px]" />
                      <button onClick={() => dispute(p)} disabled={busy === p.id} className="rounded-full bg-brand-black px-3 py-2 text-[11px] font-semibold text-white disabled:opacity-60">Submit dispute</button>
                      <button onClick={() => setDisputing('')} className="rounded-full border border-black/15 px-3 py-2 text-[11px] font-semibold">Cancel</button>
                    </div>
                  ) : (
                    <button onClick={() => setDisputing(p.id)} className="mt-1.5 text-[10.5px] font-semibold text-brand-orange underline">Dispute this penalty</button>
                  )
                )}
                {p.status === 'disputed' && <p className="mt-1 text-[10.5px] text-amber-700">Disputed: {p.dispute_reason}</p>}
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-black/10 bg-white p-5">
          <p className="font-display text-[15px] font-extrabold">Score history</p>
          <div className="mt-3 space-y-2">
            {events.length === 0 && <p className="text-[12px] text-brand-ink/45">No events recorded yet.</p>}
            {events.map((e) => (
              <div key={e.id} className="flex items-start justify-between gap-2 border-b border-black/5 pb-2 last:border-0">
                <div>
                  <p className="text-[12px] font-semibold capitalize">{String(e.event_type).replace(/_/g, ' ')}</p>
                  <p className="text-[10.5px] text-brand-ink/45">{formatDate(e.created_date)}{e.notes ? ` · ${e.notes}` : ''}</p>
                </div>
                <span className={`shrink-0 text-[11.5px] font-semibold ${Number(e.points) > 0 ? 'text-emerald-600' : Number(e.points) < 0 ? 'text-red-600' : 'text-brand-ink/40'}`}>
                  {Number(e.points) > 0 ? `+${e.points}` : e.points || '0'}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}