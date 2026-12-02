import { useEffect, useState } from 'react';
import { Loader2, CalendarOff, Plus, Trash2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { formatDate } from '@/lib/gig';

export default function TimeOffManager({ profile }) {
  const { user } = useAuth();
  const [rows, setRows] = useState([]);
  const [date, setDate] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    if (!profile?.id) return;
    const page = await base44.entities.WorkerTimeOff.filter({ worker_profile_id: profile.id }, { sort: 'date', limit: 60 });
    setRows(page.items || []);
  };

  useEffect(() => { load().catch(() => {}); }, [profile?.id]);

  const add = async () => {
    if (!date || !profile) return;
    setBusy(true);
    setError('');
    try {
      await base44.entities.WorkerTimeOff.create({
        worker_id: user.id,
        worker_profile_id: profile.id,
        worker_email: user.email,
        date,
        all_day: true,
        reason,
      });
      setDate('');
      setReason('');
      await load();
    } catch (err) {
      setError(err.message || 'Could not block that date');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id) => {
    setBusy(true);
    try {
      await base44.entities.WorkerTimeOff.delete(id);
      await load();
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-xl border border-black/10 bg-white p-5">
      <p className="flex items-center gap-2 font-display text-[15px] font-extrabold">
        <CalendarOff className="h-4 w-4 text-brand-orange" /> Blocked dates
      </p>
      <p className="mt-1 text-[11.5px] leading-relaxed text-brand-ink/50">
        Customers cannot book these dates, even inside your working hours.
      </p>
      <div className="mt-3 flex flex-wrap items-end gap-2">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-9 rounded-lg border border-black/10 px-2 text-[12px]" />
        <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (optional)" className="h-9 flex-1 rounded-lg border border-black/10 px-2 text-[12px]" />
        <button onClick={add} disabled={!date || busy} className="inline-flex items-center gap-1.5 rounded-full bg-brand-black px-4 py-2 text-[11.5px] font-semibold text-white disabled:opacity-50">
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />} Block date
        </button>
      </div>
      {error && <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-[11.5px] text-red-700">{error}</p>}
      <div className="mt-3 space-y-1.5">
        {rows.length === 0 && <p className="text-[11.5px] text-brand-ink/40">No blocked dates.</p>}
        {rows.map((r) => (
          <div key={r.id} className="flex items-center justify-between rounded-lg border border-black/10 px-3 py-2">
            <p className="text-[12px] font-medium">
              {formatDate(r.date)}{r.reason ? ` · ${r.reason}` : ''}
            </p>
            <button onClick={() => remove(r.id)} className="text-brand-ink/40 hover:text-red-600" aria-label="Remove blocked date">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}