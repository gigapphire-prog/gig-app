import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, AlertTriangle, BadgeCheck, FileWarning, Gavel, Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PageHead from '@/components/gig/PageHead';
import StatusBadge from '@/components/gig/StatusBadge';
import EmptyState from '@/components/gig/EmptyState';
import PrivateFiles from '@/components/gig/PrivateFiles';
import PenaltyActionForm from '@/components/admin/PenaltyActionForm';
import { formatDate } from '@/lib/gig';

const TIER_STYLE = {
  excellent: 'bg-emerald-50 text-emerald-700',
  reliable: 'bg-blue-50 text-blue-700',
  watch: 'bg-amber-50 text-amber-700',
  at_risk: 'bg-red-50 text-red-700',
};
const TABS = [
  ['reliability', 'Reliability'],
  ['complaints', 'Complaints'],
  ['penalties', 'Penalties'],
  ['documents', 'Documentation'],
  ['events', 'Audit trail'],
];

export default function AdminReliability() {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('reliability');
  const [openPenalty, setOpenPenalty] = useState('');
  const [notes, setNotes] = useState({});
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const load = async () => {
    const res = await base44.functions.invoke('reliabilityOps', { action: 'admin_overview' });
    if (res.data?.error) setError(res.data.error);
    else setData(res.data);
  };

  useEffect(() => { load(); }, []);

  const call = async (payload, success) => {
    setBusy(payload.worker_profile_id || payload.penalty_id || payload.action);
    setError('');
    setMessage('');
    try {
      const res = await base44.functions.invoke('reliabilityOps', payload);
      if (res.data?.error) throw new Error(res.data.error);
      setMessage(success);
      setOpenPenalty('');
      await load();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setBusy('');
    }
  };

  const resolveDispute = async (dispute, status) => {
    setBusy(dispute.id);
    setError('');
    try {
      await base44.entities.Dispute.update(dispute.id, {
        status,
        resolution_notes: notes[dispute.id] || '',
        resolved_by: 'GIG review',
      });
      setMessage('Complaint updated.');
      await load();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setBusy('');
    }
  };

  const recordViolation = (dispute) => {
    const worker = (data?.workers || []).find((w) => w.user_id === dispute.against_id);
    if (!worker) {
      setError('No worker profile is linked to this complaint');
      return;
    }
    call(
      { action: 'record_event', worker_profile_id: worker.id, event_type: 'violation', notes: `Complaint confirmed: ${dispute.reason}` },
      'Violation recorded on the reliability record.'
    );
  };

  if (!data) return <div className="h-64 animate-pulse rounded-xl bg-white" />;

  const workers = (data.workers || []).filter((w) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${w.full_name} ${w.email}`.toLowerCase().includes(q);
  });
  const atRisk = (data.workers || []).filter((w) => w.reliability_score < 60 || w.booking_restricted_until);

  return (
    <div>
      <PageHead eyebrow="Worker reliability" title="Reliability, penalties & documentation" subtitle="Review scores and complaints, apply or remove penalties, suspend accounts after review, and keep an audited record." />

      {(message || error) && (
        <div className="mb-4 space-y-2">
          {message && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">{message}</p>}
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}
        </div>
      )}

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-black/10 bg-white p-4">
          <p className="text-[10.5px] uppercase tracking-wider text-brand-ink/40">Open complaints</p>
          <p className="mt-1 font-display text-[22px] font-extrabold">{(data.disputes || []).length}</p>
        </div>
        <div className="rounded-xl border border-black/10 bg-white p-4">
          <p className="text-[10.5px] uppercase tracking-wider text-brand-ink/40">At risk or paused</p>
          <p className="mt-1 font-display text-[22px] font-extrabold">{atRisk.length}</p>
        </div>
        <div className="rounded-xl border border-black/10 bg-white p-4">
          <p className="text-[10.5px] uppercase tracking-wider text-brand-ink/40">Expiring documents</p>
          <p className="mt-1 font-display text-[22px] font-extrabold">{(data.expiring || []).length}</p>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} className={`rounded-full px-3.5 py-2 text-[11.5px] font-semibold ${tab === key ? 'bg-brand-black text-white' : 'border border-black/10 bg-white text-brand-ink/60'}`}>{label}</button>
        ))}
      </div>

      {tab === 'reliability' && (
        <div className="rounded-xl border border-black/10 bg-white p-4">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search workers by name or email" className="mb-3 h-9 w-full max-w-sm rounded-lg border border-black/10 px-3 text-[12px]" />
          <div className="space-y-2">
            {workers.length === 0 && <EmptyState compact icon={Activity} title="No workers found" description="Worker profiles appear here once created." />}
            {workers.map((w) => {
              const restricted = w.booking_restricted_until && new Date(w.booking_restricted_until) > new Date();
              return (
                <div key={w.id} className="rounded-lg border border-black/10 p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-[12.5px] font-semibold">{w.full_name} <span className="font-normal text-brand-ink/45">{w.email}</span></p>
                      <p className="mt-0.5 text-[10.5px] text-brand-ink/45">
                        {w.completed_jobs} completed · {w.last_minute_cancellations} late cancels · {w.no_shows} no-shows · {w.complaints_count} reports · {w.warnings_count} warnings
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <StatusBadge status={w.verification_status} />
                        <StatusBadge status={w.account_status} />
                        {restricted && <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700">Paused until {formatDate(w.booking_restricted_until)}</span>}
                        {w.account_status === 'suspended' && w.suspended_reason && <span className="text-[10px] text-red-600">{w.suspended_reason}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${TIER_STYLE[w.tier?.key] || TIER_STYLE.reliable}`}>{w.reliability_score} · {w.tier?.label}</span>
                      <button onClick={() => setOpenPenalty(openPenalty === w.id ? '' : w.id)} className="rounded-full border border-black/15 px-3 py-1.5 text-[10.5px] font-semibold">Apply action</button>
                      {restricted && (
                        <button onClick={() => call({ action: 'lift_restriction', worker_profile_id: w.id, notes: notes[w.id] || '' }, 'Restriction lifted.')} disabled={Boolean(busy)} className="rounded-full border border-emerald-200 px-3 py-1.5 text-[10.5px] font-semibold text-emerald-700">Lift restriction</button>
                      )}
                      {w.account_status === 'suspended' && (
                        <button onClick={() => call({ action: 'reinstate', worker_profile_id: w.id, notes: 'Reinstated after review' }, 'Account reinstated.')} disabled={Boolean(busy)} className="rounded-full border border-black/15 px-3 py-1.5 text-[10.5px] font-semibold">Reinstate</button>
                      )}
                    </div>
                  </div>
                  {openPenalty === w.id && (
                    <PenaltyActionForm worker={w} onDone={() => { setMessage('Penalty applied and audited.'); setOpenPenalty(''); load(); }} onCancel={() => setOpenPenalty('')} />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'complaints' && (
        <div className="space-y-3">
          {(data.disputes || []).length === 0 && <EmptyState icon={BadgeCheck} title="No open complaints" description="Customer and worker reports appear here for investigation." />}
          {(data.disputes || []).map((d) => (
            <div key={d.id} className="rounded-xl border border-black/10 bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-[12.5px] font-semibold capitalize">{String(d.complaint_type || 'complaint').replace(/_/g, ' ')} · {d.job_title || 'Job'}</p>
                  <p className="text-[10.5px] text-brand-ink/45">Raised by {d.raised_by_name} ({d.raised_by_role}) · {formatDate(d.created_date)}</p>
                </div>
                <StatusBadge status={d.status} />
              </div>
              <p className="mt-2 text-[12px] font-medium">{d.reason}</p>
              {d.details && <p className="mt-1 text-[11.5px] leading-relaxed text-brand-ink/60">{d.details}</p>}
              {Array.isArray(d.photos) && d.photos.length > 0 && <div className="mt-2"><PrivateFiles uris={d.photos} /></div>}
              <input value={notes[d.id] || ''} onChange={(e) => setNotes({ ...notes, [d.id]: e.target.value })} placeholder="Resolution notes" className="mt-2 h-9 w-full rounded-lg border border-black/10 px-2 text-[11.5px]" />
              <div className="mt-2 flex flex-wrap gap-2">
                <button onClick={() => resolveDispute(d, 'investigating')} disabled={busy === d.id} className="rounded-full border border-black/15 px-3 py-1.5 text-[10.5px] font-semibold">Investigating</button>
                <button onClick={() => resolveDispute(d, 'resolved_customer')} disabled={busy === d.id} className="rounded-full bg-emerald-600 px-3 py-1.5 text-[10.5px] font-semibold text-white">Resolve for customer</button>
                <button onClick={() => resolveDispute(d, 'resolved_worker')} disabled={busy === d.id} className="rounded-full bg-brand-black px-3 py-1.5 text-[10.5px] font-semibold text-white">Resolve for worker</button>
                <button onClick={() => resolveDispute(d, 'closed')} disabled={busy === d.id} className="rounded-full border border-black/15 px-3 py-1.5 text-[10.5px] font-semibold">Close</button>
                {d.raised_by_role === 'customer' && (
                  <button onClick={() => recordViolation(d)} disabled={Boolean(busy)} className="rounded-full border border-red-200 px-3 py-1.5 text-[10.5px] font-semibold text-red-600">Record violation on worker</button>
                )}
                <Link to={`/jobs/${d.job_id}`} className="self-center text-[10.5px] font-semibold text-brand-orange">Open job</Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'penalties' && (
        <div className="rounded-xl border border-black/10 bg-white p-4">
          <div className="space-y-2">
            {(data.penalties || []).length === 0 && <p className="text-[12.5px] text-brand-ink/45">No penalties awaiting review.</p>}
            {(data.penalties || []).map((p) => (
              <div key={p.id} className="rounded-lg border border-black/10 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[12.5px] font-semibold capitalize">{String(p.penalty_type).replace(/_/g, ' ')} · {p.user_email || p.user_id}</p>
                  <StatusBadge status={p.status} />
                </div>
                <p className="mt-1 text-[11.5px] text-brand-ink/60">{p.reason}</p>
                <p className="text-[10.5px] text-brand-ink/40">{formatDate(p.created_date)}{p.dispute_reason ? ` · disputed: ${p.dispute_reason}` : ''}{p.recorded_by ? ` · by ${p.recorded_by}` : ''}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <input value={notes[p.id] || ''} onChange={(e) => setNotes({ ...notes, [p.id]: e.target.value })} placeholder="Review notes" className="h-9 flex-1 rounded-lg border border-black/10 px-2 text-[11.5px]" />
                  <button onClick={() => call({ action: 'resolve_penalty', penalty_id: p.id, status: 'waived', notes: notes[p.id] || 'Waived on review', restore_points: 5 }, 'Penalty waived.')} disabled={Boolean(busy)} className="rounded-full border border-emerald-200 px-3 py-1.5 text-[10.5px] font-semibold text-emerald-700">Waive</button>
                  <button onClick={() => call({ action: 'resolve_penalty', penalty_id: p.id, status: 'charged', notes: notes[p.id] || 'Upheld on review' }, 'Penalty upheld.')} disabled={Boolean(busy)} className="rounded-full bg-brand-black px-3 py-1.5 text-[10.5px] font-semibold text-white">Uphold</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'documents' && (
        <div className="rounded-xl border border-black/10 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-[12.5px] font-semibold"><FileWarning className="h-4 w-4 text-brand-orange" /> Expiring or expired within 45 days</p>
            <div className="flex gap-2">
              <button onClick={() => call({ action: 'sweep_documents' }, 'Expired documents flagged and workers notified.')} disabled={Boolean(busy)} className="rounded-full bg-brand-black px-3.5 py-2 text-[11px] font-semibold text-white disabled:opacity-60">
                {busy === 'sweep_documents' ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Run expiration sweep'}
              </button>
              <Link to="/admin/verifications" className="rounded-full border border-black/15 px-3.5 py-2 text-[11px] font-semibold">Review documents</Link>
            </div>
          </div>
          <div className="mt-3 space-y-2">
            {(data.expiring || []).length === 0 && <p className="text-[12px] text-brand-ink/45">No documents are nearing expiry.</p>}
            {(data.expiring || []).map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-black/10 px-3 py-2">
                <div>
                  <p className="text-[12px] font-semibold capitalize">{c.credential_type} · {c.trade}</p>
                  <p className="text-[10.5px] text-brand-ink/45">{c.worker_email}{c.insurer_name ? ` · ${c.insurer_name}` : ''} · expires {formatDate(c.expiration_date)}</p>
                </div>
                <StatusBadge status={c.status} />
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'events' && (
        <div className="rounded-xl border border-black/10 bg-white p-4">
          <p className="flex items-center gap-2 font-display text-[15px] font-extrabold"><Gavel className="h-4 w-4 text-brand-orange" /> Recent reliability events</p>
          <div className="mt-3 space-y-2">
            {(data.events || []).length === 0 && <p className="text-[12px] text-brand-ink/45">No events recorded yet.</p>}
            {(data.events || []).map((e) => (
              <div key={e.id} className="flex items-start justify-between gap-2 border-b border-black/5 pb-2 last:border-0">
                <div>
                  <p className="text-[12px] font-semibold capitalize">{String(e.event_type).replace(/_/g, ' ')} <span className="font-normal text-brand-ink/45">{e.worker_email}</span></p>
                  <p className="text-[10.5px] text-brand-ink/45">{formatDate(e.created_date)}{e.notes ? ` · ${e.notes}` : ''}{e.created_by_email ? ` · by ${e.created_by_email}` : ''}</p>
                </div>
                <span className={`text-[11.5px] font-semibold ${Number(e.points) > 0 ? 'text-emerald-600' : Number(e.points) < 0 ? 'text-red-600' : 'text-brand-ink/40'}`}>{Number(e.points) > 0 ? `+${e.points}` : e.points || '0'}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 flex items-start gap-1.5 text-[10.5px] text-brand-ink/45"><AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" /> Penalties, suspensions and reinstatements are also written to the platform audit log.</p>
        </div>
      )}
    </div>
  );
}