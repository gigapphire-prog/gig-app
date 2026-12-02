import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';

const TYPES = [
  ['warning', 'Warning'],
  ['reliability_points', 'Reliability penalty'],
  ['no_show', 'No-show'],
  ['booking_restriction', 'Temporary booking restriction'],
  ['suspension', 'Account suspension'],
  ['termination', 'Account termination after review'],
  ['manual_adjustment', 'Manual adjustment'],
];

export default function PenaltyActionForm({ worker, onDone, onCancel }) {
  const [form, setForm] = useState({ penalty_type: 'warning', reason: '', points: '', duration_days: '7', amount: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (form.reason.trim().length < 5) {
      setError('A reason is required and is shown to the worker');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await base44.functions.invoke('reliabilityOps', {
        action: 'apply_penalty',
        worker_profile_id: worker.id,
        penalty_type: form.penalty_type,
        reason: form.reason,
        points: form.points === '' ? null : Number(form.points),
        duration_days: Number(form.duration_days) || 7,
        amount: Number(form.amount) || 0,
      });
      if (res.data?.error) throw new Error(res.data.error);
      onDone?.();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-2 rounded-lg border border-black/10 bg-brand-mist/50 p-3">
      {error && <p className="mb-2 rounded bg-red-50 px-2 py-1 text-[11px] text-red-700">{error}</p>}
      <div className="grid gap-2 sm:grid-cols-2">
        <select value={form.penalty_type} onChange={(e) => setForm({ ...form, penalty_type: e.target.value })} className="h-9 rounded-lg border border-black/10 bg-white px-2 text-[11.5px]">
          {TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Reason (shown to the worker)" className="h-9 rounded-lg border border-black/10 px-2 text-[11.5px]" />
        <input value={form.points} onChange={(e) => setForm({ ...form, points: e.target.value })} placeholder="Score points (optional, e.g. -10)" type="number" className="h-9 rounded-lg border border-black/10 px-2 text-[11.5px]" />
        <input value={form.duration_days} onChange={(e) => setForm({ ...form, duration_days: e.target.value })} placeholder="Days" type="number" className="h-9 rounded-lg border border-black/10 px-2 text-[11.5px]" />
      </div>
      <div className="mt-2 flex gap-2">
        <button onClick={submit} disabled={busy} className="rounded-full bg-brand-black px-3.5 py-2 text-[11px] font-semibold text-white disabled:opacity-60">
          {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Apply'}
        </button>
        <button onClick={onCancel} className="rounded-full border border-black/15 px-3 py-2 text-[11px] font-semibold">Cancel</button>
        <p className="self-center text-[10px] text-brand-ink/40">Written to the audit log. Suspension and termination require a review note.</p>
      </div>
    </div>
  );
}