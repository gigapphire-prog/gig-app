import { ShieldCheck, Scale, Loader2 } from 'lucide-react';
import { policyText, policyTone } from '@/lib/states';

const ORDER = ['deposits', 'cancellation', 'refunds', 'disputes', 'waiver', 'esignature', 'privacy', 'subscription'];

export default function CustomerPolicyPanel({ compliance, loading }) {
  if (loading) {
    return (
      <div className="mt-3 flex items-center gap-2 rounded-lg bg-brand-mist px-3 py-2.5 text-[11.5px] text-brand-ink/55">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading the policies that apply here…
      </div>
    );
  }
  const policies = compliance?.policies;
  if (!policies) return null;

  const items = ORDER.map((key) => policies[key]).filter(Boolean);

  return (
    <section className="mt-3 rounded-xl border border-black/10 bg-white p-4">
      <p className="flex items-center gap-2 font-display text-[14px] font-extrabold">
        <Scale className="h-4 w-4 text-brand-orange" /> Your protections in {compliance.state_name || 'this state'}
      </p>
      <p className="mt-1 text-[11px] leading-relaxed text-brand-ink/50">
        These terms follow the law where the work happens. GIG never applies a deposit, cancellation fee or waiver that state law does not allow.
      </p>
      <div className="mt-3 space-y-2">
        {items.map((p) => (
          <div key={p.key} className="rounded-lg border border-black/10 p-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11.5px] font-semibold">{p.label}</p>
              <span className={`rounded-full border px-2 py-0.5 text-[9.5px] font-semibold ${policyTone(p.status)}`}>{policyText(p.status)}</span>
            </div>
            {p.detail && <p className="mt-1 text-[11px] leading-relaxed text-brand-ink/60">{p.detail}</p>}
            {!p.enforceable && (
              <p className="mt-1 flex items-start gap-1 text-[10.5px] text-brand-ink/45">
                <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-brand-orange" />
                State law does not permit this term, so GIG does not apply it.
              </p>
            )}
          </div>
        ))}
      </div>
      <p className="mt-2 text-[10px] leading-relaxed text-brand-ink/40">
        GIG keeps these terms under legal review. Requirements are not legal advice.
      </p>
    </section>
  );
}