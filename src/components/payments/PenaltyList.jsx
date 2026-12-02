import StatusBadge from '@/components/gig/StatusBadge';
import { money, formatDate } from '@/lib/gig';

// Penalties and cancellation fees recorded against a customer or worker.
export default function PenaltyList({ penalties = [], empty = 'No penalties or fees on record.' }) {
  if (!penalties.length) return <p className="text-[12px] text-brand-ink/45">{empty}</p>;
  return (
    <div className="space-y-2">
      {penalties.map((p) => (
        <div key={p.id} className="rounded-lg border border-black/10 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[12.5px] font-semibold capitalize">
              {String(p.penalty_type || '').replace(/_/g, ' ')}
              {Number(p.amount) > 0 ? ` · ${money(p.amount)}` : ''}
              {Number(p.points) > 0 ? ` · ${p.points} point${Number(p.points) === 1 ? '' : 's'}` : ''}
            </p>
            <StatusBadge status={p.status} />
          </div>
          <p className="mt-1 text-[11.5px] text-brand-ink/55">{p.reason}</p>
          <p className="mt-0.5 text-[10.5px] text-brand-ink/40">
            {p.job_title ? `${p.job_title} · ` : ''}{p.tier_label ? `${p.tier_label} · ` : ''}{formatDate(p.created_date)}
          </p>
          {p.review_notes && <p className="mt-1 text-[10.5px] text-brand-ink/45">Admin: {p.review_notes}</p>}
        </div>
      ))}
    </div>
  );
}