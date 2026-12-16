import { CheckCircle2, Circle } from 'lucide-react';

export default function RequirementChecklist({ requirements = [], trades = [] }) {
  if (!requirements.length) return null;

  return (
    <section className="rounded-2xl border border-black/10 bg-white p-5 sm:p-6">
      <p className="font-display text-[15px] font-extrabold">Required before the reward unlocks</p>
      <p className="mt-1 text-[11.5px] leading-relaxed text-brand-ink/55">
        The reward applies only when every item below is met for your own trades{trades.length ? ` (${trades.join(', ')})` : ''}. None of them are skipped.
      </p>
      <ul className="mt-4 space-y-2.5">
        {requirements.map((req) => (
          <li key={req.key} className="flex items-start gap-2.5">
            {req.met
              ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              : <Circle className="mt-0.5 h-4 w-4 shrink-0 text-brand-ink/25" />}
            <div className="min-w-0">
              <p className={`text-[12.5px] font-semibold ${req.met ? 'text-brand-black' : 'text-brand-ink/70'}`}>{req.label}</p>
              <p className="text-[11px] text-brand-ink/45">{req.detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}