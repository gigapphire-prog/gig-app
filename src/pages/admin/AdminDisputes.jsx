import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Loader2, CheckCircle2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PageHead from '@/components/gig/PageHead';
import StatusBadge from '@/components/gig/StatusBadge';
import EmptyState from '@/components/gig/EmptyState';
import { formatDate } from '@/lib/gig';

const arr = (x) => (Array.isArray(x) ? x : (x?.items || []));

export default function AdminDisputes() {
  const [disputes, setDisputes] = useState([]);
  const [filter, setFilter] = useState('open');
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState({});
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    const page = await base44.entities.Dispute.list('-created_date', 200).catch(() => []);
    setDisputes(arr(page));
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const resolve = async (dispute, status) => {
    setBusy(dispute.id);
    setError('');
    setMessage('');
    try {
      const res = await base44.functions.invoke('adminOps', { action: 'resolve_dispute', dispute_id: dispute.id, status, notes: notes[dispute.id] || '' });
      if (res.data?.error) throw new Error(res.data.error);
      setMessage('Dispute updated and the reporting party notified.');
      await load();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setBusy('');
    }
  };

  const visible = disputes.filter((d) => {
    if (filter === 'open') return ['open', 'investigating'].includes(d.status);
    if (filter === 'resolved') return ['resolved_customer', 'resolved_worker', 'closed'].includes(d.status);
    return true;
  });

  return (
    <div>
      <PageHead eyebrow="Dispute management" title="Disputes" subtitle="Review issues raised on jobs, record findings and resolve the case. Both parties are notified." />

      {(message || error) && (
        <div className="mb-4 space-y-2">
          {message && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">{message}</p>}
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}
        </div>
      )}

      <div className="mb-4 flex flex-wrap gap-2">
        {[['open', 'Open'], ['resolved', 'Resolved'], ['all', 'All']].map(([key, label]) => (
          <button key={key} onClick={() => setFilter(key)} className={`rounded-full px-3.5 py-2 text-[11.5px] font-semibold ${filter === key ? 'bg-brand-black text-white' : 'border border-black/10 bg-white text-brand-ink/60'}`}>{label}</button>
        ))}
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-xl bg-white" />
      ) : visible.length === 0 ? (
        <EmptyState icon={AlertTriangle} title="No disputes in this view" description="Disputes opened by customers or workers appear here for administrator review." />
      ) : (
        <div className="space-y-3">
          {visible.map((d) => (
            <div key={d.id} className="rounded-xl border border-black/10 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[13.5px] font-semibold">{d.job_title || `Job ${d.job_id.slice(-6).toUpperCase()}`}</p>
                    <StatusBadge status={d.status} />
                  </div>
                  <p className="mt-1 text-[11.5px] text-brand-ink/50">
                    Raised by {d.raised_by_name || 'participant'} ({d.raised_by_role}) · {formatDate(d.created_date)}
                  </p>
                  <p className="mt-2 text-[12.5px] font-medium">{d.reason}</p>
                  {d.details && <p className="mt-1 max-w-[640px] text-[12px] leading-relaxed text-brand-ink/55">{d.details}</p>}
                  {d.resolution_notes && <p className="mt-2 rounded-lg bg-brand-mist/70 px-3 py-2 text-[11.5px] text-brand-ink/65">Resolution: {d.resolution_notes}</p>}
                  <Link to={`/jobs/${d.job_id}`} className="mt-2 inline-block text-[11.5px] font-semibold text-brand-orange">Open job record</Link>
                </div>
              </div>
              {['open', 'investigating'].includes(d.status) && (
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-black/5 pt-3">
                  <input value={notes[d.id] || ''} onChange={(e) => setNotes((n) => ({ ...n, [d.id]: e.target.value }))} placeholder="Resolution notes" className="h-9 min-w-[220px] flex-1 rounded-lg border border-black/10 px-3 text-[11.5px] outline-none focus:border-brand-orange" />
                  <button onClick={() => resolve(d, 'investigating')} disabled={busy === d.id} className="rounded-full border border-black/10 px-3.5 py-2 text-[11px] font-semibold text-brand-ink/60">Investigating</button>
                  <button onClick={() => resolve(d, 'resolved_customer')} disabled={busy === d.id} className="rounded-full bg-emerald-600 px-3.5 py-2 text-[11px] font-semibold text-white disabled:opacity-50">
                    {busy === d.id ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Resolve for customer'}
                  </button>
                  <button onClick={() => resolve(d, 'resolved_worker')} disabled={busy === d.id} className="rounded-full bg-brand-orange px-3.5 py-2 text-[11px] font-semibold text-white disabled:opacity-50">Resolve for worker</button>
                  <button onClick={() => resolve(d, 'closed')} disabled={busy === d.id} className="rounded-full border border-black/10 px-3.5 py-2 text-[11px] font-semibold text-brand-ink/60">Close</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 flex items-start gap-2 rounded-xl border border-black/10 bg-white p-4 text-[11.5px] text-brand-ink/55">
        <CheckCircle2 className="mt-0.5 h-4 w-4 text-brand-orange" />
        Resolutions are recorded in the administrative audit log. Refunds must be processed separately from the payments page.
      </div>
    </div>
  );
}