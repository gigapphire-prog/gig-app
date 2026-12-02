import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowUpRight } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { STATE_STATUS_ORDER, statusText, statusTone } from '@/lib/states';

export default function ComplianceSummaryCard() {
  const [states, setStates] = useState(null);

  useEffect(() => {
    base44.entities.StateCompliance.list('-created_date', 200)
      .then((page) => setStates(page.items || []))
      .catch(() => setStates([]));
  }, []);

  if (!states) return <div className="mt-3 h-24 animate-pulse rounded-xl bg-white" />;

  const counts = STATE_STATUS_ORDER.reduce((acc, key) => {
    acc[key] = states.filter((s) => (s.operational_status || 'pending_legal_review') === key).length;
    return acc;
  }, {});
  const approved = counts.approved;

  return (
    <section className="mt-3 rounded-xl border border-black/10 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 font-display text-[15px] font-extrabold"><ShieldCheck className="h-4 w-4 text-brand-orange" /> Nationwide compliance</p>
          <p className="mt-1 text-[11.5px] text-brand-ink/55">
            {states.length === 0
              ? 'No state profiles exist yet. Create the 50-state database to begin legal review.'
              : approved === 0
                ? 'No state is approved, so bookings are paused nationwide until legal review is complete.'
                : `${approved} of ${states.length} states are open for bookings.`}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-1.5">
          <Link to="/admin/compliance" className="inline-flex items-center gap-1 rounded-full bg-brand-orange px-3 py-1.5 text-[11.5px] font-semibold text-white">
            Monitor <ArrowUpRight className="h-3 w-3" />
          </Link>
          <Link to="/admin/states" className="inline-flex items-center gap-1 rounded-full border border-black/10 px-3 py-1.5 text-[11.5px] font-semibold hover:border-brand-orange hover:text-brand-orange">
            Manage <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {STATE_STATUS_ORDER.map((key) => (
          <span key={key} className={`rounded-full border px-2.5 py-1 text-[10.5px] font-semibold ${statusTone(key)}`}>
            {statusText(key)} · {counts[key]}
          </span>
        ))}
      </div>
    </section>
  );
}