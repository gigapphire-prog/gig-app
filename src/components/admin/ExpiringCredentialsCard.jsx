import { Link } from 'react-router-dom';
import { CalendarClock, ArrowUpRight } from 'lucide-react';
import { formatDate } from '@/lib/gig';

export default function ExpiringCredentialsCard({ items }) {
  return (
    <section className="rounded-xl border border-black/10 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 font-display text-[15px] font-extrabold">
            <CalendarClock className="h-4 w-4 text-brand-orange" /> Licenses & insurance expiring
          </p>
          <p className="mt-1 text-[11.5px] text-brand-ink/55">Workers lose eligibility automatically once a required credential expires.</p>
        </div>
        <Link to="/admin/verifications" className="inline-flex shrink-0 items-center gap-1 rounded-full border border-black/10 px-3 py-1.5 text-[11.5px] font-semibold hover:border-brand-orange hover:text-brand-orange">
          Queue <ArrowUpRight className="h-3 w-3" />
        </Link>
      </div>

      {!items.length ? (
        <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-[11.5px] text-emerald-700">No worker credentials expire in the next 90 days.</p>
      ) : (
        <div className="mt-3 max-h-[280px] space-y-1.5 overflow-y-auto">
          {items.map((c) => (
            <div key={c.id} className="flex items-center justify-between gap-2 rounded-lg border border-black/10 p-2.5">
              <div className="min-w-0">
                <p className="truncate text-[12px] font-semibold">{c.worker_name}</p>
                <p className="text-[10.5px] capitalize text-brand-ink/50">{c.credential_type} · {c.trade} · expires {formatDate(c.expiration_date)}</p>
              </div>
              <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[9.5px] font-semibold ${c.days < 0 ? 'border-red-200 bg-red-50 text-red-700' : c.days <= 30 ? 'border-amber-200 bg-amber-50 text-amber-700' : 'border-black/10 bg-brand-mist text-brand-ink/50'}`}>
                {c.days < 0 ? `${Math.abs(c.days)}d expired` : `${c.days}d left`}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}