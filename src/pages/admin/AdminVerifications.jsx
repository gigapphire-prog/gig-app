import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, Loader2, FileCheck2, AlertTriangle } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PageHead from '@/components/gig/PageHead';
import StatusBadge from '@/components/gig/StatusBadge';
import EmptyState from '@/components/gig/EmptyState';
import PrivateFiles from '@/components/gig/PrivateFiles';
import { formatDate } from '@/lib/gig';

const arr = (x) => (Array.isArray(x) ? x : (x?.items || []));

export default function AdminVerifications() {
  const [workers, setWorkers] = useState([]);
  const [credentials, setCredentials] = useState([]);
  const [records, setRecords] = useState([]);
  const [tab, setTab] = useState('workers');
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState({});
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    const [w, c, r] = await Promise.all([
      base44.entities.WorkerProfile.list('-created_date', 500).catch(() => []),
      base44.entities.WorkerCredential.list('-created_date', 500).catch(() => []),
      base44.entities.VerificationRecord.list('-created_date', 500).catch(() => []),
    ]);
    setWorkers(arr(w));
    setCredentials(arr(c));
    setRecords(arr(r));
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const decideWorker = async (workerId, status) => {
    setBusy(workerId);
    setError('');
    setMessage('');
    try {
      const res = await base44.functions.invoke('adminOps', { action: 'verify_worker', worker_id: workerId, status, notes: notes[workerId] || '' });
      if (res.data?.error) throw new Error(res.data.error);
      setMessage(`Worker verification ${status}.`);
      await load();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setBusy('');
    }
  };

  const decideCredential = async (credentialId, status) => {
    setBusy(credentialId);
    setError('');
    setMessage('');
    try {
      const res = await base44.functions.invoke('adminOps', { action: 'verify_credential', credential_id: credentialId, status, notes: notes[credentialId] || '' });
      if (res.data?.error) throw new Error(res.data.error);
      setMessage(`Credential ${status}.`);
      await load();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setBusy('');
    }
  };

  const pendingWorkers = workers.filter((w) => ['pending', 'not_submitted', 'rejected'].includes(w.verification_status));
  const pendingCredentials = credentials.filter((c) => c.status === 'pending');
  const identityDocs = records.filter((r) => r.type === 'identity');

  return (
    <div>
      <PageHead eyebrow="Worker verification" title="Verification review" subtitle="Review identity and trade credential submissions. Uploading a document never auto-approves a worker." />

      {(message || error) && (
        <div className="mb-4 space-y-2">
          {message && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">{message}</p>}
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}
        </div>
      )}

      <div className="mb-4 flex flex-wrap gap-2">
        {[['workers', `Workers (${pendingWorkers.length})`], ['credentials', `Credentials (${pendingCredentials.length})`], ['identity', `Identity documents (${identityDocs.length})`]].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} className={`rounded-full px-3.5 py-2 text-[11.5px] font-semibold ${tab === key ? 'bg-brand-black text-white' : 'border border-black/10 bg-white text-brand-ink/60'}`}>{label}</button>
        ))}
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-xl bg-white" />
      ) : tab === 'workers' ? (
        <div className="space-y-3">
          {pendingWorkers.length === 0 && <EmptyState icon={BadgeCheck} title="No worker applications waiting" description="New verification submissions appear here for review." />}
          {pendingWorkers.map((w) => {
            const creds = credentials.filter((c) => c.worker_id === w.id);
            const approvedCreds = creds.filter((c) => c.status === 'approved');
            return (
              <div key={w.id} className="rounded-xl border border-black/10 bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    {w.photo_url ? <img src={w.photo_url} alt={w.full_name} className="h-12 w-12 rounded-full object-cover" /> : <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-mist font-display font-bold">{w.full_name?.slice(0, 1)}</span>}
                    <div>
                      <p className="text-[14px] font-semibold">{w.full_name}</p>
                      <p className="text-[11.5px] text-brand-ink/50">{w.email} · {w.phone || 'No phone'} · {w.city || 'No city'}</p>
                      <p className="mt-1 text-[11.5px] text-brand-ink/55">Trades: {(w.trades || []).join(', ') || 'none selected'}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <StatusBadge status={w.verification_status} />
                        <span className="text-[10.5px] text-brand-ink/40">{approvedCreds.length} approved credential(s)</span>
                        <Link to={`/worker/${w.id}`} className="text-[10.5px] font-semibold text-brand-orange">View public profile</Link>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button onClick={() => decideWorker(w.id, 'approved')} disabled={busy === w.id} className="rounded-full bg-emerald-600 px-4 py-2 text-[11.5px] font-semibold text-white disabled:opacity-50">
                      {busy === w.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Approve'}
                    </button>
                    <button onClick={() => decideWorker(w.id, 'rejected')} disabled={busy === w.id} className="rounded-full border border-red-200 px-4 py-2 text-[11.5px] font-semibold text-red-600 disabled:opacity-50">Reject</button>
                    <button onClick={() => decideWorker(w.id, 'suspended')} disabled={busy === w.id} className="rounded-full border border-black/10 px-4 py-2 text-[11.5px] font-semibold text-brand-ink/60">Suspend</button>
                  </div>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <input value={notes[w.id] || ''} onChange={(e) => setNotes((n) => ({ ...n, [w.id]: e.target.value }))} placeholder="Reviewer note (sent to the worker)" className="h-9 rounded-lg border border-black/10 px-3 text-[11.5px] outline-none focus:border-brand-orange" />
                  <div className="text-[11px] text-brand-ink/45">
                    {creds.length > 0 ? `${creds.length} credential record(s) on file` : 'No credentials submitted'}
                  </div>
                </div>
                {creds.length > 0 && (
                  <div className="mt-3 space-y-1.5 border-t border-black/5 pt-3">
                    {creds.map((c) => (
                      <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-brand-mist/60 px-3 py-2 text-[11.5px]">
                        <span>{c.trade} · {c.credential_type} {c.license_number ? `#${c.license_number}` : ''} {c.expiration_date ? `· exp ${formatDate(c.expiration_date)}` : ''}</span>
                        <div className="flex items-center gap-2">
                          {c.file_uri && <PrivateFiles uris={[c.file_uri]} label="" />}
                          <StatusBadge status={c.status} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : tab === 'credentials' ? (
        <div className="space-y-3">
          {pendingCredentials.length === 0 && <EmptyState icon={FileCheck2} title="No credentials waiting" description="Credential submissions from workers appear here." />}
          {pendingCredentials.map((c) => {
            const worker = workers.find((w) => w.id === c.worker_id);
            return (
              <div key={c.id} className="rounded-xl border border-black/10 bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[13px] font-semibold">{worker?.full_name || 'Worker'} · {c.trade}</p>
                    <p className="text-[11.5px] text-brand-ink/55 capitalize">{c.credential_type} {c.license_number ? `· #${c.license_number}` : ''} {c.classification ? `· ${c.classification}` : ''}</p>
                    <p className="text-[11px] text-brand-ink/45">{c.issuing_authority || 'No issuing authority provided'}{c.expiration_date ? ` · expires ${formatDate(c.expiration_date)}` : ''}</p>
                    {c.file_uri && <div className="mt-1.5"><PrivateFiles uris={[c.file_uri]} label="Document" /></div>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input value={notes[c.id] || ''} onChange={(e) => setNotes((n) => ({ ...n, [c.id]: e.target.value }))} placeholder="Note" className="h-9 w-40 rounded-lg border border-black/10 px-2.5 text-[11.5px] outline-none focus:border-brand-orange" />
                    <button onClick={() => decideCredential(c.id, 'approved')} disabled={busy === c.id} className="rounded-full bg-emerald-600 px-3.5 py-2 text-[11px] font-semibold text-white disabled:opacity-50">Approve</button>
                    <button onClick={() => decideCredential(c.id, 'rejected')} disabled={busy === c.id} className="rounded-full border border-red-200 px-3.5 py-2 text-[11px] font-semibold text-red-600">Reject</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          {identityDocs.length === 0 && <EmptyState icon={AlertTriangle} title="No identity documents uploaded" description="Workers upload identification from their verification center." />}
          {identityDocs.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-black/10 bg-white p-4">
              <div>
                <p className="text-[13px] font-semibold">{r.worker_name || 'Worker'} · Identity</p>
                <p className="text-[11px] text-brand-ink/45">{formatDate(r.created_date)} {r.reviewed_by ? `· reviewed by ${r.reviewed_by}` : ''}</p>
                {r.notes && <p className="text-[11px] text-brand-ink/55">{r.notes}</p>}
              </div>
              <div className="flex items-center gap-2">
                {r.document_uri && <PrivateFiles uris={[r.document_uri]} label="" />}
                <StatusBadge status={r.status} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}