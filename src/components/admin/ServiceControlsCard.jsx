import { Loader2, PowerOff } from 'lucide-react';

export default function ServiceControlsCard({ states, rules, onPauseState, onDisableRule, busyKey }) {
  return (
    <section className="rounded-xl border border-black/10 bg-white p-5">
      <p className="flex items-center gap-2 font-display text-[15px] font-extrabold">
        <PowerOff className="h-4 w-4 text-brand-orange" /> Temporarily disable services
      </p>
      <p className="mt-1 text-[11.5px] text-brand-ink/55">Pausing a state or trade stops new bookings there immediately. Nothing is deleted, so it can be switched back on after review.</p>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-wider text-brand-ink/45">Open states</p>
          {!states.length ? (
            <p className="mt-1.5 text-[11px] text-brand-ink/45">No state is open for bookings.</p>
          ) : (
            <div className="mt-1.5 space-y-1">
              {states.map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-2 rounded-lg border border-black/10 px-2.5 py-1.5">
                  <span className="text-[11.5px] font-medium">{s.state_name}</span>
                  <button onClick={() => onPauseState(s)} disabled={busyKey === `state-${s.state_abbr}`} className="inline-flex items-center gap-1 rounded-full border border-orange-200 px-2 py-0.5 text-[10px] font-semibold text-orange-700 disabled:opacity-60">
                    {busyKey === `state-${s.state_abbr}` ? <Loader2 className="h-3 w-3 animate-spin" /> : null} Pause
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-wider text-brand-ink/45">Approved trade rules</p>
          {!rules.length ? (
            <p className="mt-1.5 text-[11px] text-brand-ink/45">No trade rule is approved yet.</p>
          ) : (
            <div className="mt-1.5 space-y-1">
              {rules.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-2 rounded-lg border border-black/10 px-2.5 py-1.5">
                  <span className="truncate text-[11.5px] font-medium">{r.trade} · {r.state_abbr}</span>
                  <button onClick={() => onDisableRule(r)} disabled={busyKey === `rule-${r.id}`} className="inline-flex shrink-0 items-center gap-1 rounded-full border border-red-200 px-2 py-0.5 text-[10px] font-semibold text-red-600 disabled:opacity-60">
                    {busyKey === `rule-${r.id}` ? <Loader2 className="h-3 w-3 animate-spin" /> : null} Disable
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}