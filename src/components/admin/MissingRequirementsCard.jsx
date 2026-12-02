import { Link } from 'react-router-dom';
import { FileWarning, ArrowUpRight } from 'lucide-react';

export default function MissingRequirementsCard({ rows }) {
  return (
    <section className="rounded-xl border border-black/10 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 font-display text-[15px] font-extrabold">
            <FileWarning className="h-4 w-4 text-brand-orange" /> Missing legal requirements
          </p>
          <p className="mt-1 text-[11.5px] text-brand-ink/55">States with requirement fields an administrator has not documented yet.</p>
        </div>
        <Link to="/admin/states" className="inline-flex shrink-0 items-center gap-1 rounded-full border border-black/10 px-3 py-1.5 text-[11.5px] font-semibold hover:border-brand-orange hover:text-brand-orange">
          Review <ArrowUpRight className="h-3 w-3" />
        </Link>
      </div>

      {!rows.length ? (
        <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-[11.5px] text-emerald-700">Every state profile has all requirement fields documented.</p>
      ) : (
        <div className="mt-3 max-h-[280px] space-y-1.5 overflow-y-auto">
          {rows.map((row) => (
            <div key={row.abbr} className="rounded-lg border border-black/10 p-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[12px] font-semibold">{row.name}</p>
                <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[9.5px] font-semibold text-amber-700">{row.missing.length} missing</span>
              </div>
              <p className="mt-1 text-[10.5px] leading-relaxed text-brand-ink/50">{row.missing.slice(0, 3).join(' · ')}{row.missing.length > 3 ? ` · +${row.missing.length - 3} more` : ''}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}