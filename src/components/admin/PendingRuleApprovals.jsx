import { Loader2, ShieldCheck, Check } from 'lucide-react';
import { verificationText, verificationTone, statusText, statusTone } from '@/lib/states';

export default function PendingRuleApprovals({ rows, onVerify, onApprove, busyKey }) {
  return (
    <section className="rounded-xl border border-black/10 bg-white p-5">
      <p className="flex items-center gap-2 font-display text-[15px] font-extrabold">
        <ShieldCheck className="h-4 w-4 text-brand-orange" /> Trade rules awaiting sign-off
      </p>
      <p className="mt-1 text-[11.5px] text-brand-ink/55">A rule is verified first, then approved. Bookings for that trade stay paused until both are recorded.</p>

      {!rows.length ? (
        <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-[11.5px] text-emerald-700">No trade rules are waiting on review.</p>
      ) : (
        <div className="mt-3 space-y-1.5">
          {rows.map((rule) => {
            const verified = ['verified', 'approved'].includes(rule.verification_status);
            const key = `${rule.state_abbr}-${rule.trade}`;
            return (
              <div key={rule.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-black/10 p-2.5">
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-semibold">{rule.trade} · {rule.state_abbr}</p>
                  <p className="text-[10.5px] text-brand-ink/50">Next review {rule.next_review_date || 'not set'}</p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`rounded-full border px-2 py-0.5 text-[9.5px] font-semibold ${verificationTone(rule.verification_status)}`}>{verificationText(rule.verification_status)}</span>
                  <span className={`rounded-full border px-2 py-0.5 text-[9.5px] font-semibold ${statusTone(rule.approval_status)}`}>{statusText(rule.approval_status)}</span>
                  {!verified ? (
                    <button onClick={() => onVerify(rule)} disabled={busyKey === key} className="inline-flex items-center gap-1 rounded-full bg-brand-black px-2.5 py-1 text-[10px] font-semibold text-white disabled:opacity-60">
                      {busyKey === key ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />} Verify
                    </button>
                  ) : (
                    <button onClick={() => onApprove(rule)} disabled={busyKey === key || rule.approval_status === 'approved'} className="inline-flex items-center gap-1 rounded-full bg-brand-orange px-2.5 py-1 text-[10px] font-semibold text-white disabled:opacity-60">
                      {busyKey === key ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />} Approve
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}