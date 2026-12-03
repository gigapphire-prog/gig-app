import { BadgeCheck } from 'lucide-react';
import Stars from '@/components/gig/Stars';
import ReportReviewDialog from '@/components/gig/ReportReviewDialog';
import { formatDate } from '@/lib/gig';

// Reviews shown on profiles and job pages. Every review comes from a completed booking.
export default function ReviewList({ reviews = [], currentUserId, canReport = false, onReported, showJob = false, emptyText = 'No reviews yet. Reviews appear after completed jobs.' }) {
  if (!reviews.length) return <p className="text-[12px] text-brand-ink/45">{emptyText}</p>;

  return (
    <div className="space-y-3">
      {reviews.map((r) => (
        <div key={r.id} className="rounded-lg border border-black/10 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <p className="text-[12.5px] font-semibold">{r.reviewer_name}</p>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[9.5px] font-semibold text-emerald-700">
                <BadgeCheck className="h-2.5 w-2.5" /> Verified job
              </span>
            </div>
            <Stars value={r.rating} />
          </div>
          <p className="mt-1 text-[12px] leading-relaxed text-brand-ink/60">{r.comment || 'No written feedback.'}</p>
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[10.5px] text-brand-ink/35">
              {formatDate(r.created_date)}
              {showJob && r.job_title ? ` · ${r.job_title}` : ''}
              {r.reviewer_role === 'worker' ? ' · worker rated customer' : ''}
            </p>
            {canReport && currentUserId && r.reviewer_id !== currentUserId && (
              <ReportReviewDialog review={r} onDone={onReported} />
            )}
          </div>
        </div>
      ))}
    </div>
  );
}