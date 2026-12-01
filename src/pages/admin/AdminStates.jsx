import { useEffect, useState } from 'react';
import { Search, Loader2, Database, ShieldCheck, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PageHead from '@/components/gig/PageHead';
import StateEditor from '@/components/admin/StateEditor';
import { STATE_STATUS_ORDER, statusTone, statusText } from '@/lib/states';

const arr = (x) => (Array.isArray(x) ? x : (x?.items || []));

export default function AdminStates() {
  const [states, setStates] = useState([]);
  const [trades, setTrades] = useState([]);
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState('');
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    const [s, t, r] = await Promise.all([
      base44.entities.StateCompliance.list('-created_date', 200).catch(() => []),
      base44.entities.TradeCategory.list('sort_order', 200).catch(() => []),
      base44.entities.StateTradeRule.list('-created_date', 500).catch(() => []),
    ]);
    setStates(arr(s).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0)));
    setTrades(arr(t));
    setRules(arr(r));
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const seed = async () => {
    setBusy(true); setError(''); setMessage('');
    try {
      const res = await base44.functions.invoke('complianceOps', { action: 'seed_states' });
      if (res.data?.error) throw new Error(res.data.error);
      setMessage(`${res.data.created} state profiles created as Pending Legal Review. No state was approved automatically.`);
      await load();
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Could not create state profiles');
    } finally {
      setBusy(false);
    }
  };

  const profile = states.find((s) => s.state_abbr === selected) || null;
  const counts = STATE_STATUS_ORDER.reduce((acc, key) => {
    acc[key] = states.filter((s) => (s.operational_status || 'pending_legal_review') === key).length;
    return acc;
  }, {});

  const visible = states.filter((s) => {
    const status = s.operational_status || 'pending_legal_review';
    if (filter !== 'all' && status !== filter) return false;
    const q = query.trim().toLowerCase();
    if (q && !`${s.state_name} ${s.state_abbr}`.toLowerCase().includes(q)) return false;
    return true;
  });

  return (
    <div>
      <PageHead
        eyebrow="Nationwide compliance"
        title="State operations & licensing"
        subtitle="Every state starts at Pending Legal Review. GIG only books work where an administrator has reviewed the requirements and approved the state and trade."
        actions={states.length < 50 ? (
          <button onClick={seed} disabled={busy} className="inline-flex items-center gap-1.5 rounded-full bg-brand-orange px-4 py-2.5 text-[12.5px] font-semibold text-white disabled:opacity-60">
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Database className="h-3.5 w-3.5" />} Create 50 state profiles
          </button>
        ) : null}
      />

      {(message || error) && (
        <div className="mb-4 space-y-2">
          {message && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">{message}</p>}
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}
        </div>
      )}

      <div className="mb-4 flex flex-wrap gap-2">
        <button onClick={() => setFilter('all')} className={`rounded-full border px-3 py-1.5 text-[11.5px] font-semibold ${filter === 'all' ? 'border-brand-black bg-brand-black text-white' : 'border-black/10 bg-white text-brand-ink/60'}`}>
          All states · {states.length}
        </button>
        {STATE_STATUS_ORDER.map((key) => (
          <button key={key} onClick={() => setFilter(key)} className={`rounded-full border px-3 py-1.5 text-[11.5px] font-semibold ${filter === key ? 'border-brand-black bg-brand-black text-white' : 'border-black/10 bg-white text-brand-ink/60'}`}>
            {statusText(key)} · {counts[key]}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-xl bg-white" />
      ) : !states.length ? (
        <div className="rounded-xl border border-dashed border-black/15 bg-white p-8 text-center">
          <ShieldCheck className="mx-auto h-6 w-6 text-brand-orange" />
          <p className="mt-2 text-[13px] font-semibold">No state compliance profiles yet</p>
          <p className="mx-auto mt-1 max-w-[420px] text-[12px] text-brand-ink/55">Create the 50-state database to begin legal review. Nothing is approved automatically and no legal requirements are pre-filled.</p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
          <div className="rounded-xl border border-black/10 bg-white">
            <div className="border-b border-black/10 p-3">
              <div className="flex items-center gap-2 rounded-lg border border-black/10 px-3">
                <Search className="h-3.5 w-3.5 text-brand-ink/40" />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search states" className="h-10 flex-1 text-[12.5px] outline-none" />
              </div>
            </div>
            <div className="max-h-[560px] divide-y divide-black/5 overflow-y-auto">
              {visible.map((s) => {
                const status = s.operational_status || 'pending_legal_review';
                const approvedTrades = (s.approved_trade_categories || []).length;
                return (
                  <button
                    key={s.id}
                    onClick={() => setSelected(s.state_abbr)}
                    className={`flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left transition hover:bg-brand-mist/60 ${selected === s.state_abbr ? 'bg-brand-mist' : ''}`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-black font-display text-[11px] font-bold text-white">{s.state_abbr}</span>
                      <div className="min-w-0">
                        <p className="truncate text-[12.5px] font-semibold">{s.state_name}</p>
                        <p className="text-[10.5px] text-brand-ink/45">{approvedTrades} trade{approvedTrades === 1 ? '' : 's'} approved · {s.last_compliance_review_date || 'No review date'}</p>
                      </div>
                    </div>
                    <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[9.5px] font-semibold ${statusTone(status)}`}>{statusText(status)}</span>
                  </button>
                );
              })}
              {!visible.length && <p className="p-6 text-center text-[12px] text-brand-ink/45">No states match this filter.</p>}
            </div>
          </div>

          {profile ? (
            <div className="relative">
              <button onClick={() => setSelected('')} className="absolute right-3 top-3 z-10 rounded-full border border-black/10 bg-white p-1.5 text-brand-ink/50 lg:hidden"><X className="h-3.5 w-3.5" /></button>
              <StateEditor
                key={profile.id}
                profile={profile}
                trades={trades}
                rules={rules.filter((r) => r.state_abbr === profile.state_abbr)}
                onSaved={load}
              />
            </div>
          ) : (
            <div className="hidden rounded-xl border border-dashed border-black/15 bg-white p-8 text-center lg:block">
              <p className="text-[12.5px] font-semibold">Select a state to review it</p>
              <p className="mx-auto mt-1 max-w-[300px] text-[11.5px] text-brand-ink/50">Update licensing, insurance and tax requirements, record the review date, then approve or restrict the state.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}