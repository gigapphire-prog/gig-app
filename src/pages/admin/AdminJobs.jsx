import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Loader2, XCircle, ShieldCheck } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PageHead from '@/components/gig/PageHead';
import StatusBadge from '@/components/gig/StatusBadge';
import { money, formatDate, STATUS_LABELS } from '@/lib/gig';

const arr = (x) => (Array.isArray(x) ? x : (x?.items || []));

export default function AdminJobs() {
  const [jobs, setJobs] = useState([]);
  const [trades, setTrades] = useState([]);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [trade, setTrade] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    const [j, t] = await Promise.all([
      base44.entities.Job.list('-created_date', 500).catch(() => []),
      base44.entities.TradeCategory.filter({ active: true }, { sort: 'sort_order' }).catch(() => []),
    ]);
    setJobs(arr(j));
    setTrades(arr(t));
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const cancel = async (job) => {
    setBusy(job.id);
    setError('');
    setMessage('');
    try {
      const res = await base44.functions.invoke('adminOps', { action: 'cancel_job', job_id: job.id, reason: 'Cancelled by GIG administrator' });
      if (res.data?.error) throw new Error(res.data.error);
      setMessage(`"${job.title}" cancelled.`);
      await load();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setBusy('');
    }
  };

  const verifyPermit = async (job) => {
    setBusy(job.id);
    setError('');
    setMessage('');
    try {
      await base44.entities.Job.update(job.id, {
        permit_status: 'verified',
        permit_verified_by: 'admin',
        permit_verified_at: new Date().toISOString(),
      });
      setMessage(`Permit verified for "${job.title}".`);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy('');
    }
  };

  const filtered = jobs.filter((j) => {
    if (status && j.status !== status) return false;
    if (trade && j.trade !== trade) return false;
    if (q) {
      const hay = `${j.title} ${j.customer_name} ${j.customer_email} ${j.assigned_worker_name} ${j.city} ${j.zip}`.toLowerCase();
      if (!hay.includes(q.toLowerCase())) return false;
    }
    return true;
  });

  return (
    <div>
      <PageHead eyebrow="Job management" title="All jobs" subtitle="Search by customer, worker, trade or date. Administrators can cancel jobs when authorized." />

      {(message || error) && (
        <div className="mb-4 space-y-2">
          {message && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">{message}</p>}
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}
        </div>
      )}

      <div className="mb-4 grid gap-2 sm:grid-cols-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-ink/30" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Customer, worker or job" className="h-10 w-full rounded-lg border border-black/10 bg-white pl-9 pr-3 text-[12.5px] outline-none focus:border-brand-orange" />
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="h-10 rounded-lg border border-black/10 bg-white px-3 text-[12.5px] outline-none focus:border-brand-orange">
          <option value="">All statuses</option>
          {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select value={trade} onChange={(e) => setTrade(e.target.value)} className="h-10 rounded-lg border border-black/10 bg-white px-3 text-[12.5px] outline-none focus:border-brand-orange">
          <option value="">All trades</option>
          {trades.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
        </select>
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-xl bg-white" />
      ) : (
        <div className="overflow-hidden rounded-xl border border-black/10 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead>
                <tr className="border-b border-black/10 bg-brand-mist/50 text-[10.5px] uppercase tracking-wider text-brand-ink/45">
                  <th className="px-4 py-3 font-semibold">Job</th>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Worker</th>
                  <th className="px-4 py-3 font-semibold">Schedule</th>
                  <th className="px-4 py-3 font-semibold">Total</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((j) => (
                  <tr key={j.id} className="border-b border-black/5 text-[12px] last:border-0">
                    <td className="px-4 py-3">
                      <Link to={`/jobs/${j.id}`} className="font-semibold hover:text-brand-orange">{j.title}</Link>
                      <p className="text-[10.5px] text-brand-ink/40">{j.trade} · {j.city} {j.zip}</p>
                      {j.permit_required && <p className="text-[10.5px] font-semibold text-brand-orange">Permit {j.permit_status}{j.permit_number ? ` · ${j.permit_number}` : ''}</p>}
                    </td>
                    <td className="px-4 py-3"><p className="text-brand-ink/70">{j.customer_name || '—'}</p><p className="text-[10.5px] text-brand-ink/40">{j.customer_email}</p></td>
                    <td className="px-4 py-3 text-brand-ink/60">{j.assigned_worker_name || 'Unassigned'}</td>
                    <td className="px-4 py-3 text-brand-ink/55">{formatDate(j.preferred_date)}<p className="text-[10.5px] text-brand-ink/40">{j.preferred_time || ''}</p></td>
                    <td className="px-4 py-3"><p className="font-semibold">{money(j.quoted_amount || j.budget)}</p><StatusBadge status={j.payment_status} /></td>
                    <td className="px-4 py-3"><StatusBadge status={j.status} /></td>
                    <td className="px-4 py-3">
                      {j.permit_required && j.permit_status !== 'verified' && (
                        <button onClick={() => verifyPermit(j)} disabled={busy === j.id} className="mb-1.5 inline-flex items-center gap-1 rounded-full border border-brand-orange px-2.5 py-1 text-[10.5px] font-semibold text-brand-orange disabled:opacity-50">
                          {busy === j.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <ShieldCheck className="h-3 w-3" />} Verify permit
                        </button>
                      )}
                      {!['cancelled', 'completed', 'paid'].includes(j.status) && (
                        <button onClick={() => cancel(j)} disabled={busy === j.id} className="inline-flex items-center gap-1 rounded-full border border-red-200 px-2.5 py-1 text-[10.5px] font-semibold text-red-600 disabled:opacity-50">
                          {busy === j.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <XCircle className="h-3 w-3" />} Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && <tr><td colSpan={7} className="px-4 py-10 text-center text-[12.5px] text-brand-ink/40">No jobs match those filters.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}