import { useEffect, useState } from 'react';
import { Loader2, CalendarDays, Save } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import PageHead from '@/components/gig/PageHead';
import { DAY_NAMES } from '@/lib/gig';

const DEFAULT_ROW = (day) => ({ day_of_week: day, start_time: '08:00', end_time: '17:00', is_available: day >= 1 && day <= 5, max_jobs_per_day: 2 });

export default function Availability() {
  const { user } = useAuth();
  const [worker, setWorker] = useState(null);
  const [rows, setRows] = useState([]);
  const [radius, setRadius] = useState(25);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const p = await base44.entities.WorkerProfile.filter({ user_id: user.id });
      const profile = (p.items || [])[0] || null;
      setWorker(profile);
      setRadius(profile?.service_radius || 25);
      if (profile) {
        const page = await base44.entities.WorkerAvailability.filter({ worker_id: profile.id }, { sort: 'day_of_week' });
        const existing = page.items || [];
        const merged = [0, 1, 2, 3, 4, 5, 6].map((day) => existing.find((r) => Number(r.day_of_week) === day) || DEFAULT_ROW(day));
        setRows(merged);
      }
      setLoading(false);
    };
    load();
  }, [user]);

  const updateRow = (day, key, value) => {
    setRows((prev) => prev.map((r) => (Number(r.day_of_week) === day ? { ...r, [key]: value } : r)));
  };

  const save = async () => {
    if (!worker) return;
    setSaving(true);
    setError('');
    setMessage('');
    try {
      await Promise.all(rows.map((r) => {
        const payload = {
          worker_id: worker.id,
          worker_email: user.email,
          day_of_week: Number(r.day_of_week),
          start_time: r.start_time,
          end_time: r.end_time,
          is_available: r.is_available,
          max_jobs_per_day: Number(r.max_jobs_per_day) || 1,
          service_radius: Number(radius) || 25,
        };
        return r.id ? base44.entities.WorkerAvailability.update(r.id, payload) : base44.entities.WorkerAvailability.create(payload);
      }));
      await base44.functions.invoke('workerProfileOps', {
        action: 'save_availability',
        service_radius: Number(radius) || 25,
        availability_summary: rows.filter((r) => r.is_available).map((r) => DAY_NAMES[r.day_of_week].slice(0, 3)).join(', '),
      });
      setMessage('Availability saved. Customers will see these hours on your profile.');
      const page = await base44.entities.WorkerAvailability.filter({ worker_id: worker.id }, { sort: 'day_of_week' });
      const existing = page.items || [];
      setRows([0, 1, 2, 3, 4, 5, 6].map((day) => existing.find((r) => Number(r.day_of_week) === day) || DEFAULT_ROW(day)));
    } catch (err) {
      setError(err.message || 'Could not save availability');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="h-64 animate-pulse rounded-xl bg-white" />;

  if (!worker) {
    return (
      <div className="mx-auto max-w-xl rounded-xl border border-black/10 bg-white p-8 text-center">
        <p className="font-display text-lg font-extrabold">Set up your worker profile first</p>
        <a href="/worker-profile" className="mt-4 inline-flex rounded-full bg-brand-orange px-5 py-2.5 text-[12.5px] font-semibold text-white">Open profile</a>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHead eyebrow="Availability" title="When can you work?" subtitle="Set your weekly hours, maximum daily jobs and service radius. Local time." />

      <div className="rounded-xl border border-black/10 bg-white p-5">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-brand-orange" />
          <p className="font-display text-[15px] font-extrabold">Weekly schedule</p>
        </div>
        <div className="mt-4 space-y-2">
          {rows.map((r) => (
            <div key={r.day_of_week} className="grid grid-cols-2 items-center gap-2 rounded-lg border border-black/10 p-3 sm:grid-cols-[130px_1fr_1fr_100px_90px]">
              <label className="flex items-center gap-2 text-[12.5px] font-semibold">
                <input type="checkbox" checked={r.is_available} onChange={(e) => updateRow(r.day_of_week, 'is_available', e.target.checked)} className="h-4 w-4 accent-[#FF6B00]" />
                {DAY_NAMES[r.day_of_week]}
              </label>
              <input type="time" value={r.start_time} disabled={!r.is_available} onChange={(e) => updateRow(r.day_of_week, 'start_time', e.target.value)} className="h-9 rounded-lg border border-black/10 px-2 text-[12px] disabled:opacity-40" />
              <input type="time" value={r.end_time} disabled={!r.is_available} onChange={(e) => updateRow(r.day_of_week, 'end_time', e.target.value)} className="h-9 rounded-lg border border-black/10 px-2 text-[12px] disabled:opacity-40" />
              <div className="flex items-center gap-1">
                <input type="number" min="1" max="8" value={r.max_jobs_per_day} disabled={!r.is_available} onChange={(e) => updateRow(r.day_of_week, 'max_jobs_per_day', e.target.value)} className="h-9 w-16 rounded-lg border border-black/10 px-2 text-[12px] disabled:opacity-40" />
                <span className="text-[10.5px] text-brand-ink/45">jobs</span>
              </div>
              <span className={`text-[10.5px] font-semibold uppercase tracking-wider ${r.is_available ? 'text-emerald-600' : 'text-brand-ink/30'}`}>{r.is_available ? 'Open' : 'Off'}</span>
            </div>
          ))}
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-[12px] font-medium text-brand-ink/60">Service radius (miles)</label>
            <input type="number" value={radius} onChange={(e) => setRadius(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
          </div>
          <div className="flex items-end">
            <p className="text-[11px] leading-relaxed text-brand-ink/45">Bookings are only offered within your radius. Existing confirmed bookings are not affected by later changes.</p>
          </div>
        </div>

        {message && <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">{message}</p>}
        {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}

        <button onClick={save} disabled={saving} className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-orange px-5 py-2.5 text-[12.5px] font-semibold text-white disabled:opacity-60">
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} Save availability
        </button>
      </div>
    </div>
  );
}