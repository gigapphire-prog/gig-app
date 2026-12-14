import { useEffect, useMemo, useState } from 'react';
import { Loader2, CalendarDays, Clock, MapPin, CheckCircle2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import StateSelect from '@/components/gig/StateSelect';
import { money } from '@/lib/gig';

const todayISO = () => new Date().toISOString().slice(0, 10);
const plusDays = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

export default function BookingRequestForm({ onCreated }) {
  const { user } = useAuth();
  const [trades, setTrades] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [trade, setTrade] = useState('');
  const [workerId, setWorkerId] = useState('');
  const [date, setDate] = useState(plusDays(1));
  const [duration, setDuration] = useState(2);
  const [slots, setSlots] = useState([]);
  const [startTime, setStartTime] = useState('');
  const [form, setForm] = useState({ address: '', city: '', state: '', zip: '', description: '', notes: '' });
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);

  useEffect(() => {
    base44.entities.TradeCategory.list('-created_date', 50)
      .then((page) => setTrades((page.items || []).filter((t) => t.active !== false)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!trade) { setWorkers([]); setWorkerId(''); return; }
    base44.functions.invoke('browseWorkers', { trade, state: form.state })
      .then((res) => {
        const list = res.data?.workers || [];
        setWorkers(list);
        setWorkerId((current) => (list.some((w) => w.user_id === current) ? current : ''));
      })
      .catch(() => setWorkers([]));
  }, [trade, form.state]);

  useEffect(() => {
    if (!workerId || !date) { setSlots([]); setStartTime(''); return; }
    let active = true;
    setLoadingSlots(true);
    setStartTime('');
    base44.functions.invoke('bookingOps', { action: 'slots', worker_id: workerId, date, duration_hours: Number(duration) })
      .then((res) => { if (active) setSlots(res.data?.slots || []); })
      .catch(() => { if (active) setSlots([]); })
      .finally(() => { if (active) setLoadingSlots(false); });
    return () => { active = false; };
  }, [workerId, date, duration]);

  const worker = useMemo(() => workers.find((w) => w.user_id === workerId) || null, [workers, workerId]);
  const estimated = worker && worker.hourly_rate ? Number(worker.hourly_rate) * Number(duration) : 0;

  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setDone(null);
    if (!form.state) { setError('Choose the state where the work happens.'); setBusy(false); return; }
    try {
      const res = await base44.functions.invoke('bookingOps', {
        action: 'create',
        worker_id: workerId,
        service_category: trade,
        date,
        start_time: startTime,
        duration_hours: Number(duration),
        amount: estimated || undefined,
        address: form.address,
        city: form.city,
        state: form.state,
        zip: form.zip,
        description: form.description,
        notes: form.notes,
      });
      if (res.data?.error) setError(res.data.error);
      else {
        setDone(res.data.booking);
        setStartTime('');
        setSlots([]);
        update('description', '');
        update('notes', '');
        if (onCreated) await onCreated();
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Could not create the booking');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-xl border border-black/10 bg-white p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="text-[12px] font-medium text-brand-ink/60">Service category</label>
          <select value={trade} onChange={(e) => { setTrade(e.target.value); setStartTime(''); }} className="mt-1 h-11 w-full rounded-lg border border-black/10 bg-white px-3 text-[13px]">
            <option value="">Choose a service</option>
            {trades.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
          </select>
        </div>
        <div>
          <label className="text-[12px] font-medium text-brand-ink/60">Worker</label>
          <select value={workerId} onChange={(e) => setWorkerId(e.target.value)} disabled={!trade} className="mt-1 h-11 w-full rounded-lg border border-black/10 bg-white px-3 text-[13px] disabled:opacity-50">
            <option value="">{trade ? (workers.length ? 'Choose a worker' : 'No verified workers for this service') : 'Pick a service first'}</option>
            {workers.map((w) => <option key={w.user_id} value={w.user_id}>{w.full_name} · {w.city || w.state || ''}</option>)}
          </select>
        </div>
        <div>
          <label className="text-[12px] font-medium text-brand-ink/60">Date</label>
          <input type="date" min={todayISO()} max={plusDays(31)} value={date} onChange={(e) => setDate(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px]" />
        </div>
        <div>
          <label className="text-[12px] font-medium text-brand-ink/60">Estimated hours</label>
          <select value={duration} onChange={(e) => setDuration(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 bg-white px-3 text-[13px]">
            {[1, 2, 3, 4, 6, 8].map((h) => <option key={h} value={h}>{h} hour{h === 1 ? '' : 's'}</option>)}
          </select>
        </div>
      </div>

      <div className="mt-4">
        <p className="flex items-center gap-1.5 text-[12px] font-medium text-brand-ink/60">
          <Clock className="h-3.5 w-3.5" /> Available times
        </p>
        {loadingSlots ? (
          <div className="mt-2 flex items-center gap-2 text-[12px] text-brand-ink/50"><Loader2 className="h-4 w-4 animate-spin text-brand-orange" /> Checking availability…</div>
        ) : !workerId ? (
          <p className="mt-2 text-[12px] text-brand-ink/45">Choose a worker to see their open times.</p>
        ) : slots.length === 0 ? (
          <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[12px] text-amber-800">No open times that day. Try another date.</p>
        ) : (
          <div className="mt-2 flex flex-wrap gap-2">
            {slots.map((iso) => {
              const label = new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
              return (
                <button
                  type="button"
                  key={iso}
                  onClick={() => setStartTime(iso)}
                  className={`rounded-full border px-3.5 py-2 text-[12px] font-semibold transition ${startTime === iso ? 'border-brand-orange bg-brand-orange text-white' : 'border-black/10 hover:border-black/30'}`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="text-[12px] font-medium text-brand-ink/60">Service address</label>
          <input required value={form.address} onChange={(e) => update('address', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px]" />
        </div>
        <div>
          <label className="text-[12px] font-medium text-brand-ink/60">City</label>
          <input required value={form.city} onChange={(e) => update('city', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px]" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[12px] font-medium text-brand-ink/60">State</label>
            <StateSelect value={form.state} onChange={(v) => update('state', v)} className="mt-1" />
          </div>
          <div>
            <label className="text-[12px] font-medium text-brand-ink/60">ZIP</label>
            <input required value={form.zip} onChange={(e) => update('zip', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px]" />
          </div>
        </div>
        <div className="sm:col-span-2">
          <label className="text-[12px] font-medium text-brand-ink/60">What needs doing?</label>
          <textarea required rows={3} value={form.description} onChange={(e) => update('description', e.target.value)} className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2 text-[13px]" />
        </div>
      </div>

      {worker && (
        <p className="mt-3 flex items-center gap-1.5 text-[11.5px] text-brand-ink/55">
          <MapPin className="h-3.5 w-3.5" /> {worker.full_name} serves {worker.service_radius || 25} miles around {worker.city || worker.state || 'their area'}
          {estimated ? ` · estimated ${money(estimated)}` : ''}
        </p>
      )}

      {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}
      {done && (
        <p className="mt-3 flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-800">
          <CheckCircle2 className="h-4 w-4" /> Request sent. {done.worker_name} has 30 minutes to accept, then the slot is released.
        </p>
      )}

      <button type="submit" disabled={busy || !workerId || !startTime} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-orange px-6 py-3 text-[13px] font-semibold text-white disabled:opacity-50">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarDays className="h-4 w-4" />}
        Request this booking
      </button>
    </form>
  );
}