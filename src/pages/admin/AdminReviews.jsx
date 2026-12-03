import { useEffect, useState } from 'react';
import { ShieldAlert, Loader2, Eye, EyeOff } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PageHead from '@/components/gig/PageHead';
import EmptyState from '@/components/gig/EmptyState';
import Stars from '@/components/gig/Stars';
import ReviewReportCard from '@/components/admin/ReviewReportCard';
import { formatDate } from '@/lib/gig';

const arr = (x) => (Array.isArray(x) ? x : (x?.items || []));

export default function AdminReviews() {
  const [reports, setReports] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    const [reps, flagged, hidden] = await Promise.all([
      base44.entities.ReviewReport.list('-created_date', 200),
      base44.entities.Review.filter({ flagged: true }, { sort: '-created_date', limit: 100 }),
      base44.entities.Review.filter({ hidden: true }, { sort: '-created_date', limit: 100 }),
    ]);
    setReports(arr(reps));
    const merged = [...arr(flagged), ...arr(hidden)];
    setReviews(Array.from(new Map(merged.map((r) => [r.id, r])).values()));
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const moderate = async (review, hidden) => {
    setBusy(review.id);
    setError('');
    try {
      const res = await base44.functions.invoke('adminOps', { action: 'moderate_review', review_id: review.id, hidden, flagged: false });
      if (res.data?.error) throw new Error(res.data.error);
      await load();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setBusy('');
    }
  };

  const open = reports.filter((r) => r.status === 'open');
  const decided = reports.filter((r) => r.status !== 'open');

  return (
    <div>
      <PageHead
        eyebrow="Review protection"
        title="Reviews & reports"
        subtitle="Reviews come only from completed bookings, one per person per job. Decide reported reviews here and keep every decision audited."
      />

      {error && <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}

      {loading ? (
        <div className="h-64 animate-pulse rounded-xl bg-white" />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1.3fr_0.7fr]">
          <div className="space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-ink/45">Awaiting review ({open.length})</p>
            {open.length === 0 ? (
              <EmptyState icon={ShieldAlert} title="No reviews reported" description="Reports from customers and workers about reviews appear here." />
            ) : (
              open.map((r) => <ReviewReportCard key={r.id} report={r} onDecided={load} />)
            )}

            {decided.length > 0 && (
              <>
                <p className="pt-2 text-[11px] font-semibold uppercase tracking-wider text-brand-ink/45">Decided</p>
                {decided.map((r) => <ReviewReportCard key={r.id} report={r} onDecided={load} />)}
              </>
            )}
          </div>

          <div className="space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-ink/45">Flagged or hidden reviews</p>
            {reviews.length === 0 && <p className="text-[12px] text-brand-ink/45">No flagged or hidden reviews.</p>}
            {reviews.map((r) => (
              <div key={r.id} className="rounded-xl border border-black/10 bg-white p-3.5">
                <div className="flex items-center justify-between">
                  <p className="text-[12px] font-semibold">{r.reviewer_name} → {r.reviewee_name}</p>
                  <Stars value={r.rating} />
                </div>
                <p className="mt-1 text-[11.5px] text-brand-ink/60">{r.comment || 'No written feedback.'}</p>
                <p className="mt-1 text-[10px] text-brand-ink/35">{r.job_title || 'Job'} · {formatDate(r.created_date)}{r.hidden ? ' · hidden' : ' · published'}</p>
                <button
                  onClick={() => moderate(r, !r.hidden)}
                  disabled={busy === r.id}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-black/10 px-3 py-1.5 text-[10.5px] font-semibold text-brand-ink/60 disabled:opacity-50"
                >
                  {busy === r.id ? <Loader2 className="h-3 w-3 animate-spin" /> : r.hidden ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                  {r.hidden ? 'Restore review' : 'Hide review'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}