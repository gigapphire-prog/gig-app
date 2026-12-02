import { CalendarRange } from 'lucide-react';
import { formatDate } from '@/lib/gig';

function Row({ item, tone }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-black/10 px-2.5 py-1.5">
      <span className="min-w-0 truncate text-[11.5px] font-medium">{item.label}</span>
      <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[9.5px] font-semibold ${tone}`}>{item.note || formatDate(item.date)}</span>
    </div>
  );
}

export default function RegulatoryWatchCard({ overdue, upcoming }) {
  return (
    <section className="rounded-xl border border-black/10 bg-white p-5">
      <p className="flex items-center gap-2 font-display text-[15px] font-extrabold">
        <CalendarRange className="h-4 w-4 text-brand-orange" /> Regulatory watch
      </p>
      <p className="mt-1 text-[11.5px] text-brand-ink/55">Reviews that are due and rule changes with a future effective date.</p>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-wider text-brand-ink/45">Reviews due</p>
          {!overdue.length ? (
            <p className="mt-1.5 text-[11px] text-brand-ink/45">No review dates have passed.</p>
          ) : (
            <div className="mt-1.5 space-y-1">
              {overdue.map((item) => <Row key={item.key} item={item} tone="border-amber-200 bg-amber-50 text-amber-700" />)}
            </div>
          )}
        </div>
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-wider text-brand-ink/45">Effective soon</p>
          {!upcoming.length ? (
            <p className="mt-1.5 text-[11px] text-brand-ink/45">No future effective dates recorded.</p>
          ) : (
            <div className="mt-1.5 space-y-1">
              {upcoming.map((item) => <Row key={item.key} item={item} tone="border-blue-200 bg-blue-50 text-blue-700" />)}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}