import { useEffect, useState } from 'react';
import { AlertTriangle, Loader2, Upload, ImageIcon } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import PageHead from '@/components/gig/PageHead';
import StatusBadge from '@/components/gig/StatusBadge';
import PrivateFiles from '@/components/gig/PrivateFiles';
import DisputeThread from '@/components/dispute/DisputeThread';
import { formatDate } from '@/lib/gig';

const arr = (x) => (Array.isArray(x) ? x : (x?.items || []));
const TYPES = [
  ['work_quality', 'Work quality'],
  ['no_show', 'Worker did not show up'],
  ['late_arrival', 'Late arrival'],
  ['safety', 'Unsafe behaviour'],
  ['fraud', 'Fraud or fake documents'],
  ['unprofessional', 'Unprofessional conduct'],
  ['refund', 'Refund request'],
  ['other', 'Something else'],
];

export default function ReportProblem() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [reports, setReports] = useState([]);
  const [form, setForm] = useState({ job_id: '', complaint_type: 'work_quality', reason: '', details: '', photos: [] });
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [openCase, setOpenCase] = useState('');

  const load = async () => {
    const [mine, assigned, disputes] = await Promise.all([
      base44.entities.Job.filter({ customer_id: user.id }, { sort: '-created_date', limit: 50 }).catch(() => []),
      base44.entities.Job.filter({ assigned_worker_id: user.id }, { sort: '-created_date', limit: 50 }).catch(() => []),
      base44.entities.Dispute.filter({ $or: [{ raised_by_id: user.id }, { against_id: user.id }] }, { sort: '-created_date', limit: 50 }).catch(() => []),
    ]);
    const all = [...arr(mine), ...arr(assigned)];
    const unique = Array.from(new Map(all.map((j) => [j.id, j])).values());
    setJobs(unique);
    setReports(arr(disputes));
    setLoading(false);
  };

  useEffect(() => { if (user) load(); }, [user]);

  const uploadPhotos = async (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    setUploading(true);
    setError('');
    try {
      const uploaded = [];
      for (const file of files) {
        const res = await base44.integrations.Core.UploadPrivateFile({ file });
        if (res?.file_uri) uploaded.push(res.file_uri);
      }
      setForm((f) => ({ ...f, photos: [...f.photos, ...uploaded] }));
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    if (!form.job_id) {
      setError('Choose the job this report is about');
      return;
    }
    if (form.reason.trim().length < 5) {
      setError('Add a short summary of the problem');
      return;
    }
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const res = await base44.functions.invoke('reliabilityOps', {
        action: 'report_problem',
        job_id: form.job_id,
        complaint_type: form.complaint_type,
        reason: form.reason,
        details: form.details,
        photos: form.photos,
      });
      if (res.data?.error) throw new Error(res.data.error);
      setMessage('Report submitted. GIG reviews reports and records the outcome. Support can follow up with you.');
      setForm({ job_id: '', complaint_type: 'work_quality', reason: '', details: '', photos: [] });
      await load();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="h-64 animate-pulse rounded-xl bg-white" />;

  return (
    <div>
      <PageHead eyebrow="Customer protection" title="Report a problem" subtitle="Report unsafe or fraudulent behaviour, dispute completed work, or ask for a refund. Attach photos or documents to support the report." />

      {(message || error) && (
        <div className="mb-4 space-y-2">
          {message && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">{message}</p>}
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="rounded-xl border border-black/10 bg-white p-5">
          <p className="flex items-center gap-2 font-display text-[15px] font-extrabold"><AlertTriangle className="h-4 w-4 text-brand-orange" /> New report</p>
          <div className="mt-3 space-y-3">
            <div>
              <label className="text-[10.5px] font-semibold uppercase tracking-wider text-brand-ink/45">Job</label>
              <select value={form.job_id} onChange={(e) => setForm({ ...form, job_id: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-black/10 bg-white px-3 text-[12.5px] outline-none focus:border-brand-orange">
                <option value="">Select a job</option>
                {jobs.map((j) => <option key={j.id} value={j.id}>{j.title} · {j.status}</option>)}
              </select>
              {jobs.length === 0 && <p className="mt-1 text-[10.5px] text-brand-ink/45">No jobs on your account yet.</p>}
            </div>
            <div>
              <label className="text-[10.5px] font-semibold uppercase tracking-wider text-brand-ink/45">What happened</label>
              <select value={form.complaint_type} onChange={(e) => setForm({ ...form, complaint_type: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-black/10 bg-white px-3 text-[12.5px] outline-none focus:border-brand-orange">
                {TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[10.5px] font-semibold uppercase tracking-wider text-brand-ink/45">Summary</label>
              <input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="One line summary" className="mt-1 h-10 w-full rounded-lg border border-black/10 px-3 text-[12.5px] outline-none focus:border-brand-orange" />
            </div>
            <div>
              <label className="text-[10.5px] font-semibold uppercase tracking-wider text-brand-ink/45">Details</label>
              <textarea value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} rows={4} placeholder="What happened, when, and what outcome you are asking for" className="mt-1 w-full rounded-lg border border-black/10 px-3 py-2 text-[12.5px] outline-none focus:border-brand-orange" />
            </div>
            <div>
              <label className="text-[10.5px] font-semibold uppercase tracking-wider text-brand-ink/45">Photos and documents</label>
              <label className="mt-1 flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-black/15 px-3 py-2.5 text-[11.5px] text-brand-ink/55">
                {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                {uploading ? 'Uploading...' : 'Add files'}
                <input type="file" multiple accept="image/*,.pdf" onChange={uploadPhotos} className="hidden" disabled={uploading} />
              </label>
              <p className="mt-1 text-[10px] text-brand-ink/40">Files are stored privately and only visible to you and GIG reviewers.</p>
              {form.photos.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {form.photos.map((uri, i) => (
                    <span key={uri} className="inline-flex items-center gap-1 rounded-full bg-brand-mist px-2 py-1 text-[10px] text-brand-ink/60">
                      <ImageIcon className="h-3 w-3" /> File {i + 1}
                      <button onClick={() => setForm({ ...form, photos: form.photos.filter((p) => p !== uri) })} className="text-red-500">×</button>
                    </span>
                  ))}
                </div>
              )}
            </div>
            <button onClick={submit} disabled={busy} className="w-full rounded-full bg-brand-black px-4 py-2.5 text-[12px] font-semibold text-white disabled:opacity-60">
              {busy ? 'Submitting...' : 'Submit report'}
            </button>
            <p className="text-[10.5px] leading-relaxed text-brand-ink/45">
              A report does not automatically charge or penalise anyone. GIG reviews it, and a confirmed customer report is recorded on the worker's reliability record.
            </p>
          </div>
        </section>

        <section className="rounded-xl border border-black/10 bg-white p-5">
          <p className="font-display text-[15px] font-extrabold">Your reports and cases</p>
          <div className="mt-3 space-y-2">
            {reports.length === 0 && <p className="text-[12px] text-brand-ink/45">You have not reported anything yet.</p>}
            {reports.map((r) => (
              <div key={r.id} className="rounded-lg border border-black/10 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[12.5px] font-semibold capitalize">{String(r.complaint_type || 'report').replace(/_/g, ' ')}</p>
                  <StatusBadge status={r.status} />
                </div>
                <p className="mt-1 text-[11.5px] text-brand-ink/60">{r.reason}</p>
                <p className="text-[10.5px] text-brand-ink/40">{r.job_title || 'Job'} · {formatDate(r.created_date)}</p>
                {r.resolution_notes && <p className="mt-1 rounded bg-brand-mist/60 px-2 py-1 text-[10.5px] text-brand-ink/60">Resolution: {r.resolution_notes}</p>}
                {Array.isArray(r.photos) && r.photos.length > 0 && <div className="mt-2"><PrivateFiles uris={r.photos} /></div>}
                {r.refund_id && <p className="mt-1 text-[10.5px] font-semibold text-brand-orange">A refund for this case was requested and is reviewed by GIG.</p>}
                <button onClick={() => setOpenCase(openCase === r.id ? '' : r.id)} className="mt-2 text-[10.5px] font-semibold text-brand-orange">
                  {openCase === r.id ? 'Hide conversation' : 'Case conversation and updates'}
                </button>
                {openCase === r.id && (
                  <div className="mt-2">
                    <DisputeThread disputeId={r.id} closed={r.status === 'closed'} onPosted={load} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}