import { useEffect, useState } from 'react';
import { Plus, Loader2, Trash2, MapPin, Tags } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PageHead from '@/components/gig/PageHead';
import TradeIcon from '@/components/gig/TradeIcon';
import StatusBadge from '@/components/gig/StatusBadge';
import StateSelect from '@/components/gig/StateSelect';
import { stateName } from '@/lib/states';

const arr = (x) => (Array.isArray(x) ? x : (x?.items || []));

export default function AdminTrades() {
  const [trades, setTrades] = useState([]);
  const [areas, setAreas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [tradeForm, setTradeForm] = useState({ name: '', description: '', requires_license: false, required_credential_label: '', service_class: 'general_labor' });
  const [city, setCity] = useState('');
  const [areaState, setAreaState] = useState('AZ');

  const load = async () => {
    const [t, a] = await Promise.all([
      base44.entities.TradeCategory.list('-created_date', 200).catch(() => []),
      base44.entities.ServiceArea.list('launch_order', 200).catch(() => []),
    ]);
    setTrades(arr(t).sort((x, y) => (x.sort_order || 0) - (y.sort_order || 0)));
    setAreas(arr(a));
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const addTrade = async (e) => {
    e.preventDefault();
    setBusy('trade');
    setError('');
    setMessage('');
    try {
      await base44.entities.TradeCategory.create({
        name: tradeForm.name,
        slug: tradeForm.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        description: tradeForm.description,
        icon: tradeForm.name.toLowerCase().includes('hvac') ? 'wind' : 'hard-hat',
        requires_license: tradeForm.requires_license,
        service_class: tradeForm.service_class || (tradeForm.requires_license ? 'licensed' : 'general_labor'),
        required_credential_label: tradeForm.required_credential_label,
        active: true,
        sort_order: trades.length + 1,
      });
      await base44.functions.invoke('adminOps', { action: 'log', entry_action: 'create_trade', target_type: 'TradeCategory', target_id: tradeForm.name, details: tradeForm.name });
      setTradeForm({ name: '', description: '', requires_license: false, required_credential_label: '', service_class: 'general_labor' });
      setMessage('Trade category added. It appears immediately on the marketplace.');
      await load();
    } catch (err) {
      setError(err.message || 'Could not add trade');
    } finally {
      setBusy('');
    }
  };

  const toggleTrade = async (trade) => {
    setBusy(trade.id);
    try {
      await base44.entities.TradeCategory.update(trade.id, { active: !trade.active });
      await load();
    } finally {
      setBusy('');
    }
  };

  const toggleLicense = async (trade) => {
    setBusy(trade.id);
    try {
      await base44.entities.TradeCategory.update(trade.id, { requires_license: !trade.requires_license });
      await load();
    } finally {
      setBusy('');
    }
  };

  // The classification decides whether the service is free (general labor) or needs a membership.
  const setServiceClass = async (trade, value) => {
    setBusy(trade.id);
    try {
      await base44.entities.TradeCategory.update(trade.id, { service_class: value });
      await load();
    } finally {
      setBusy('');
    }
  };

  const removeTrade = async (trade) => {
    setBusy(trade.id);
    try {
      await base44.entities.TradeCategory.delete(trade.id);
      await load();
    } catch (err) {
      setError('This trade is referenced by existing jobs and cannot be removed. Deactivate it instead.');
    } finally {
      setBusy('');
    }
  };

  const addArea = async (e) => {
    e.preventDefault();
    if (!city.trim()) return;
    setBusy('area');
    try {
      await base44.entities.ServiceArea.create({ city: city.trim(), state: areaState, state_name: stateName(areaState), zip_codes: [], active: true, launch_order: areas.length + 1 });
      setCity('');
      setMessage('Service area added.');
      await load();
    } catch (err) {
      setError(err.message || 'Could not add service area');
    } finally {
      setBusy('');
    }
  };

  const toggleArea = async (area) => {
    setBusy(area.id);
    try {
      await base44.entities.ServiceArea.update(area.id, { active: !area.active });
      await load();
    } finally {
      setBusy('');
    }
  };

  return (
    <div>
      <PageHead eyebrow="Marketplace configuration" title="Trades & service areas" subtitle="Add trade categories and launch markets without rebuilding the application. Licensing requirements are configurable per trade." />

      {(message || error) && (
        <div className="mb-4 space-y-2">
          {message && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">{message}</p>}
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}
        </div>
      )}

      {loading ? (
        <div className="h-64 animate-pulse rounded-xl bg-white" />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1.3fr_0.7fr]">
          <section className="rounded-xl border border-black/10 bg-white p-5">
            <p className="flex items-center gap-2 font-display text-[15px] font-extrabold"><Tags className="h-4 w-4 text-brand-orange" /> Trade categories</p>
            <div className="mt-3 space-y-2">
              {trades.map((t) => (
                <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-black/10 p-3">
                  <div className="flex items-center gap-2.5">
                    <TradeIcon trade={t.name} size="sm" />
                    <div>
                      <p className="text-[12.5px] font-semibold">{t.name}</p>
                      <p className="text-[10.5px] text-brand-ink/45">{t.description || 'No description'}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge status={t.active ? 'active' : 'closed'} label={t.active ? 'Active' : 'Hidden'} />
                    <button onClick={() => toggleLicense(t)} disabled={busy === t.id} className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold ${t.requires_license ? 'border-brand-orange/40 text-brand-orange' : 'border-black/10 text-brand-ink/50'}`}>
                      {t.requires_license ? 'License required' : 'No license'}
                    </button>
                    <select
                      value={t.service_class || (t.requires_license ? 'licensed' : 'general_labor')}
                      onChange={(e) => setServiceClass(t, e.target.value)}
                      disabled={busy === t.id}
                      className="h-7 rounded-full border border-black/10 bg-white px-2 text-[10px] font-semibold text-brand-ink/60 outline-none"
                    >
                      <option value="general_labor">Free · general labor</option>
                      <option value="licensed">Membership · licensed</option>
                      <option value="restricted">Membership · restricted</option>
                    </select>
                    <button onClick={() => toggleTrade(t)} disabled={busy === t.id} className="rounded-full border border-black/10 px-2.5 py-1 text-[10px] font-semibold text-brand-ink/60">{t.active ? 'Hide' : 'Show'}</button>
                    <button onClick={() => removeTrade(t)} disabled={busy === t.id} className="rounded-full border border-red-200 p-1 text-red-500"><Trash2 className="h-3 w-3" /></button>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={addTrade} className="mt-4 rounded-xl border border-dashed border-black/15 p-4">
              <p className="text-[12px] font-semibold">Add a trade category</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <input required value={tradeForm.name} onChange={(e) => setTradeForm((f) => ({ ...f, name: e.target.value }))} placeholder="Trade name" className="h-10 rounded-lg border border-black/10 px-3 text-[12px] outline-none focus:border-brand-orange" />
                <input value={tradeForm.required_credential_label} onChange={(e) => setTradeForm((f) => ({ ...f, required_credential_label: e.target.value }))} placeholder="Required credential label" className="h-10 rounded-lg border border-black/10 px-3 text-[12px] outline-none focus:border-brand-orange" />
                <input value={tradeForm.description} onChange={(e) => setTradeForm((f) => ({ ...f, description: e.target.value }))} placeholder="Short description" className="h-10 rounded-lg border border-black/10 px-3 text-[12px] outline-none focus:border-brand-orange sm:col-span-2" />
              </div>
              <label className="mt-2 inline-flex items-center gap-2 text-[11.5px] text-brand-ink/60">
                <input type="checkbox" checked={tradeForm.requires_license} onChange={(e) => setTradeForm((f) => ({ ...f, requires_license: e.target.checked }))} className="h-4 w-4 accent-[#FF6B00]" /> Regulated trade — approved credential required
              </label>
              <select
                value={tradeForm.service_class}
                onChange={(e) => setTradeForm((f) => ({ ...f, service_class: e.target.value }))}
                className="mt-2 block h-10 w-full rounded-lg border border-black/10 px-3 text-[12px] outline-none focus:border-brand-orange"
              >
                <option value="general_labor">General labor — free for everyone</option>
                <option value="licensed">Licensed service — membership required</option>
                <option value="restricted">Restricted service — membership plus approval</option>
              </select>
              <button type="submit" disabled={busy === 'trade'} className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-brand-orange px-4 py-2 text-[11.5px] font-semibold text-white disabled:opacity-60">
                {busy === 'trade' ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />} Add trade
              </button>
            </form>
          </section>

          <section className="rounded-xl border border-black/10 bg-white p-5">
            <p className="flex items-center gap-2 font-display text-[15px] font-extrabold"><MapPin className="h-4 w-4 text-brand-orange" /> Service areas</p>
            <div className="mt-3 space-y-1.5">
              {areas.map((a) => (
                <div key={a.id} className="flex items-center justify-between rounded-lg border border-black/10 px-3 py-2">
                  <span className="text-[12px] font-medium">{a.city}, {a.state}</span>
                  <button onClick={() => toggleArea(a)} disabled={busy === a.id} className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${a.active ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
                    {a.active ? 'Active' : 'Paused'}
                  </button>
                </div>
              ))}
            </div>
            <form onSubmit={addArea} className="mt-3 space-y-2">
              <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Add city" className="h-10 w-full rounded-lg border border-black/10 px-3 text-[12px] outline-none focus:border-brand-orange" />
              <StateSelect value={areaState} onChange={setAreaState} className="!h-10 text-[12px]" />
              <button type="submit" disabled={busy === 'area'} className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-brand-black text-[11.5px] font-semibold text-white"><Plus className="h-3.5 w-3.5" /> Add service area</button>
            </form>
            <p className="mt-3 text-[10.5px] leading-relaxed text-brand-ink/40">Service areas can be added in any state. Bookings only open once that state's compliance profile is approved.</p>
          </section>
        </div>
      )}
    </div>
  );
}