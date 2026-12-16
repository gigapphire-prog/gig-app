import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, MapPin, CalendarDays, Clock, ShieldCheck, Loader2, CheckCircle2,
  Truck, PlayCircle, Flag, CreditCard, XCircle, Upload, AlertTriangle,
} from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PermitPanel from '@/components/gig/PermitPanel';
import { useAuth } from '@/lib/AuthContext';
import StatusBadge from '@/components/gig/StatusBadge';
import Stars from '@/components/gig/Stars';
import TradeIcon from '@/components/gig/TradeIcon';
import PrivateFiles from '@/components/gig/PrivateFiles';
import JobChat from '@/components/gig/JobChat';
import ReviewDialog from '@/components/gig/ReviewDialog';
import ReviewList from '@/components/gig/ReviewList';
import CustomerPolicyPanel from '@/components/gig/CustomerPolicyPanel';
import { money, formatDate, formatTime } from '@/lib/gig';
import { serviceLabel } from '@/lib/automotive';

const TIMELINE = ['posted', 'applications_received', 'booking_confirmed', 'on_the_way', 'in_progress', 'awaiting_approval', 'completed', 'paid'];

export default function JobDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const [job, setJob] = useState(null);
  const [booking, setBooking] = useState(null);
  const [applications, setApplications] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [worker, setWorker] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [applyOpen, setApplyOpen] = useState(false);
  const [applyForm, setApplyForm] = useState({ message: '', quote: '' });
  const [completeOpen, setCompleteOpen] = useState(false);
  const [completeForm, setCompleteForm] = useState({ notes: '', photos: [] });
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [disputeForm, setDisputeForm] = useState({ complaint_type: 'work_quality', reason: '', details: '', photos: [] });
  const [payNotice, setPayNotice] = useState('');
  const [uploading, setUploading] = useState(false);
  const [policies, setPolicies] = useState(null);
  const [policyLoading, setPolicyLoading] = useState(true);

  const load = async () => {
    const j = await base44.entities.Job.get(id).catch(() => null);
    setJob(j);
    if (j) {
      const [b, r] = await Promise.all([
        base44.entities.Booking.filter({ job_id: id }),
        base44.entities.Review.filter({ job_id: id }),
      ]);
      setBooking((b.items || [])[0] || null);
      setReviews((r.items || []).filter((x) => !x.hidden));
      if (user && (j.customer_id === user.id || user.role === 'admin')) {
        const apps = await base44.entities.JobApplication.filter({ job_id: id }, { sort: '-created_date' });
        setApplications(apps.items || []);
      }
      if (j.assigned_worker_id) {
        const res = await base44.functions.invoke('browseWorkers', { user_id: j.assigned_worker_id });
        setWorker(res.data?.worker || null);
      }
    }
    setLoading(false);
  };

  useEffect(() => { if (user) load(); }, [id, user]);

  useEffect(() => {
    if (!job?.state || !job?.trade) return;
    let active = true;
    setPolicyLoading(true);
    base44.functions.invoke('complianceOps', { action: 'check', state: job.state, trade: job.trade, city: job.city })
      .then((res) => { if (active) setPolicies(res.data?.compliance || null); })
      .catch(() => { if (active) setPolicies(null); })
      .finally(() => { if (active) setPolicyLoading(false); });
    return () => { active = false; };
  }, [job?.state, job?.trade, job?.city]);

  useEffect(() => {
    if (params.get('payment') === 'success') {
      setMessage('Checking your payment with Base44 Payments...');
      base44.functions.invoke('confirmPayment', { job_id: id })
        .then((res) => {
          if (res.data?.confirmed) setMessage('Payment confirmed. The job is marked paid.');
          else if (res.data?.pending) setMessage('Payment is still processing with Base44 Payments. Check again in a moment.');
          else setMessage('Payment received. If the status does not update, use Check payment status.');
          return load();
        })
        .catch(() => setMessage('Payment received. Use Check payment status to refresh.'));
    }
    if (params.get('payment') === 'cancelled') setMessage('Checkout was cancelled. You can try the payment again when ready.');
  }, [params, id]);

  const run = async (fn, payload, successMessage, busyKey = 'action') => {
    setBusy(busyKey);
    setError('');
    setMessage('');
    try {
      const res = await fn(payload);
      if (res.data?.error) throw new Error(res.data.error);
      if (successMessage) setMessage(successMessage);
      await load();
      return res.data;
    } catch (e) {
      setError(e.response?.data?.error || e.message || 'Something went wrong');
      return null;
    } finally {
      setBusy('');
    }
  };

  const accept = () => run((p) => base44.functions.invoke('claimJob', p), { action: 'accept', job_id: id }, 'Job claimed. The customer has been notified.', 'accept');
  const selectWorker = (applicationId) => run((p) => base44.functions.invoke('claimJob', p), { action: 'select', job_id: id, application_id: applicationId }, 'Worker selected and booking confirmed.', `select-${applicationId}`);
  const apply = async () => {
    const ok = await run((p) => base44.functions.invoke('claimJob', p), { action: 'apply', job_id: id, message: applyForm.message, quote: Number(applyForm.quote) || job.budget }, 'Application sent. The customer will review it.', 'apply');
    if (ok) setApplyOpen(false);
  };
  const workflow = (action, payload = {}) => run((p) => base44.functions.invoke('jobWorkflow', p), { action, job_id: id, ...payload }, 'Job updated.', action);

  const complete = async () => {
    const ok = await run((p) => base44.functions.invoke('jobWorkflow', p), {
      action: 'complete', job_id: id, notes: completeForm.notes, photos: completeForm.photos,
    }, 'Completion submitted for customer approval.', 'complete');
    if (ok) { setCompleteOpen(false); setCompleteForm({ notes: '', photos: [] }); }
  };

  const uploadCompletion = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await base44.integrations.Core.UploadPrivateFile({ file });
      setCompleteForm((f) => ({ ...f, photos: [...f.photos, res.file_uri] }));
    } catch (e) {
      setError('Could not upload that photo.');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const uploadDispute = async (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    setUploading(true);
    try {
      const uploaded = [];
      for (const file of files) {
        const res = await base44.integrations.Core.UploadPrivateFile({ file });
        if (res?.file_uri) uploaded.push(res.file_uri);
      }
      setDisputeForm((f) => ({ ...f, photos: [...f.photos, ...uploaded] }));
    } catch (e) {
      setError('Could not upload that file.');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const pay = async () => {
    setBusy('pay');
    setError('');
    setPayNotice('');
    try {
      const res = await base44.functions.invoke('create-checkout', { kind: 'job', job_id: id });
      if (res.data?.redirectUrl) { window.location.href = res.data.redirectUrl; return; }
      setPayNotice(res.data?.error || 'Checkout is not available right now.');
    } catch (e) {
      setPayNotice(e.response?.data?.error || e.message || 'Could not start checkout');
    } finally {
      setBusy('');
    }
  };

  const checkPayment = async () => {
    setBusy('check');
    setError('');
    setMessage('Checking payment status...');
    try {
      const res = await base44.functions.invoke('confirmPayment', { job_id: id });
      if (res.data?.confirmed) setMessage('Payment confirmed. The job is marked paid.');
      else if (res.data?.pending) setMessage('Payment is still processing with Base44 Payments. Try again shortly.');
      else setMessage('No confirmed payment found for this job yet.');
      await load();
    } catch (e) {
      setError(e.response?.data?.error || e.message || 'Could not check payment status');
    } finally {
      setBusy('');
    }
  };

  if (loading) {
    return <div className="mx-auto max-w-5xl space-y-4"><div className="h-32 animate-pulse rounded-xl bg-white" /><div className="h-64 animate-pulse rounded-xl bg-white" /></div>;
  }

  if (!job) {
    return (
      <div className="mx-auto max-w-md rounded-xl border border-black/10 bg-white p-8 text-center">
        <p className="font-display text-lg font-extrabold">Job not available</p>
        <p className="mt-2 text-[12.5px] text-brand-ink/55">This job may belong to another account or no longer exists.</p>
        <Link to="/my-jobs" className="mt-4 inline-flex rounded-full bg-brand-black px-5 py-2.5 text-[12.5px] font-semibold text-white">Back to my jobs</Link>
      </div>
    );
  }

  const isCustomer = job.customer_id === user?.id;
  const isWorker = job.assigned_worker_id === user?.id;
  const isAdmin = user?.role === 'admin';
  const myReview = reviews.find((r) => r.reviewer_id === user?.id);
  const openForWork = ['posted', 'applications_received'].includes(job.status) && !job.assigned_worker_id;
  const activeIndex = TIMELINE.indexOf(job.status);

  return (
    <div className="mx-auto max-w-5xl">
      <Link to={isWorker ? '/my-jobs' : '/my-jobs'} className="mb-4 inline-flex items-center gap-1.5 text-[12px] font-medium text-brand-ink/50 hover:text-brand-orange">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to jobs
      </Link>

      {(message || error || payNotice) && (
        <div className="mb-4 space-y-2">
          {message && <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12px] text-emerald-800">{message}</p>}
          {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}
          {payNotice && <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-800">{payNotice}</p>}
        </div>
      )}

      <div className="rounded-2xl border border-black/10 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <TradeIcon trade={job.trade} size="lg" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-xl font-extrabold">{job.title}</h1>
                <StatusBadge status={job.status} />
              </div>
              <p className="mt-1 text-[12px] text-brand-ink/50">{job.trade}{job.auto_service ? ` · ${serviceLabel(job.auto_service)}` : ''} · Job #{job.id.slice(-6).toUpperCase()}</p>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-brand-ink/55">
                <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {[job.city, job.state].filter(Boolean).join(', ')}, {job.zip}</span>
                <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" /> {formatDate(job.preferred_date)}</span>
                <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {formatTime(job.preferred_time)} · {job.duration_hours} hrs</span>
              </div>
            </div>
          </div>
          <div className="text-right">
            <p className="font-display text-2xl font-black">{money(job.quoted_amount || job.budget)}</p>
            <p className="text-[10.5px] uppercase tracking-wider text-brand-ink/40">{job.payment_status === 'paid' ? 'Paid' : 'Job total'}</p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2 border-t border-black/5 pt-4">
          {isWorker && openForWork && (
            <>
              <button onClick={accept} disabled={busy === 'accept'} className="inline-flex items-center gap-1.5 rounded-full bg-brand-orange px-4 py-2.5 text-[12px] font-semibold text-white disabled:opacity-60">
                {busy === 'accept' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />} Accept job
              </button>
              <button onClick={() => setApplyOpen((v) => !v)} className="rounded-full border border-black/10 px-4 py-2.5 text-[12px] font-semibold">Apply with a quote</button>
            </>
          )}
          {isWorker && job.status === 'booking_confirmed' && (
            <button onClick={() => workflow('start_trip')} className="inline-flex items-center gap-1.5 rounded-full bg-brand-black px-4 py-2.5 text-[12px] font-semibold text-white"><Truck className="h-3.5 w-3.5" /> On the way</button>
          )}
          {isWorker && job.status === 'on_the_way' && (
            <button onClick={() => workflow('start')} className="inline-flex items-center gap-1.5 rounded-full bg-brand-black px-4 py-2.5 text-[12px] font-semibold text-white"><PlayCircle className="h-3.5 w-3.5" /> Start work</button>
          )}
          {isWorker && job.status === 'in_progress' && (
            <button onClick={() => setCompleteOpen((v) => !v)} className="inline-flex items-center gap-1.5 rounded-full bg-brand-orange px-4 py-2.5 text-[12px] font-semibold text-white"><CheckCircle2 className="h-3.5 w-3.5" /> Mark complete</button>
          )}
          {isCustomer && job.status === 'awaiting_approval' && (
            <>
              <button onClick={() => workflow('approve')} className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2.5 text-[12px] font-semibold text-white"><CheckCircle2 className="h-3.5 w-3.5" /> Approve completion</button>
              <button onClick={() => setDisputeOpen((v) => !v)} className="rounded-full border border-red-200 px-4 py-2.5 text-[12px] font-semibold text-red-600">Open dispute</button>
            </>
          )}
          {isCustomer && ['booking_confirmed', 'in_progress', 'awaiting_approval', 'completed'].includes(job.status) && job.payment_status !== 'paid' && (
            <button onClick={pay} disabled={busy === 'pay'} className="inline-flex items-center gap-1.5 rounded-full bg-brand-black px-4 py-2.5 text-[12px] font-semibold text-white disabled:opacity-60">
              {busy === 'pay' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CreditCard className="h-3.5 w-3.5" />} Pay securely
            </button>
          )}
          {isCustomer && job.payment_status === 'processing' && (
            <button onClick={checkPayment} disabled={busy === 'check'} className="inline-flex items-center gap-1.5 rounded-full border border-black/10 px-4 py-2.5 text-[12px] font-semibold disabled:opacity-60">
              {busy === 'check' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} Check payment status
            </button>
          )}
          {['completed', 'paid'].includes(job.status) && (isCustomer || isWorker) && !myReview && (
            <ReviewDialog job={job} revieweeName={isCustomer ? job.assigned_worker_name : job.customer_name} onDone={load} />
          )}
          {(isCustomer || isWorker) && !['cancelled', 'completed', 'paid'].includes(job.status) && (
            <button onClick={() => setCancelOpen((v) => !v)} className="inline-flex items-center gap-1.5 rounded-full border border-black/10 px-4 py-2.5 text-[12px] font-semibold text-brand-ink/60"><XCircle className="h-3.5 w-3.5" /> Cancel</button>
          )}
          {isAdmin && job.status !== 'cancelled' && (
            <button onClick={() => setCancelOpen((v) => !v)} className="rounded-full border border-red-200 px-4 py-2.5 text-[12px] font-semibold text-red-600">Admin cancel</button>
          )}
        </div>

        <PermitPanel job={job} isCustomer={isCustomer} onDone={load} />

        {applyOpen && (
          <div className="mt-4 rounded-xl border border-black/10 bg-brand-mist/50 p-4">
            <p className="text-[12.5px] font-semibold">Apply with your quote</p>
            <textarea rows={3} value={applyForm.message} onChange={(e) => setApplyForm((f) => ({ ...f, message: e.target.value }))} placeholder="Why you're a good fit and when you can start." className="mt-2 w-full rounded-lg border border-black/10 p-2.5 text-[12.5px] outline-none focus:border-brand-orange" />
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <input type="number" value={applyForm.quote} onChange={(e) => setApplyForm((f) => ({ ...f, quote: e.target.value }))} placeholder={`Quote (${money(job.budget)})`} className="h-10 w-40 rounded-lg border border-black/10 px-3 text-[12.5px] outline-none focus:border-brand-orange" />
              <button onClick={apply} disabled={busy === 'apply'} className="rounded-full bg-brand-orange px-4 py-2.5 text-[12px] font-semibold text-white disabled:opacity-60">
                {busy === 'apply' ? 'Sending...' : 'Send application'}
              </button>
            </div>
          </div>
        )}

        {completeOpen && (
          <div className="mt-4 rounded-xl border border-black/10 bg-brand-mist/50 p-4">
            <p className="text-[12.5px] font-semibold">Completion details</p>
            <textarea rows={3} value={completeForm.notes} onChange={(e) => setCompleteForm((f) => ({ ...f, notes: e.target.value }))} placeholder="What was completed, parts used, anything the customer should know." className="mt-2 w-full rounded-lg border border-black/10 p-2.5 text-[12.5px] outline-none focus:border-brand-orange" />
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-black/20 px-3 py-2 text-[11.5px] font-medium text-brand-ink/60">
                {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />} Add completion photo
                <input type="file" accept="image/*" className="hidden" onChange={uploadCompletion} disabled={uploading} />
              </label>
              <span className="text-[11px] text-brand-ink/45">{completeForm.photos.length} photo(s) attached</span>
              <button onClick={complete} disabled={busy === 'complete'} className="ml-auto rounded-full bg-brand-orange px-4 py-2.5 text-[12px] font-semibold text-white disabled:opacity-60">
                {busy === 'complete' ? 'Submitting...' : 'Request approval'}
              </button>
            </div>
            <p className="mt-2 text-[10.5px] text-brand-ink/40">Photos are stored privately and shared with the customer and GIG administrators.</p>
          </div>
        )}

        {cancelOpen && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50/50 p-4">
            <p className="text-[12.5px] font-semibold text-red-800">Cancel this job</p>
            <p className="mt-1 text-[11.5px] text-red-700/80">Cancellation is recorded on the job and both parties are notified. Review the cancellation policy before continuing.</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <input value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="Reason for cancelling" className="h-10 flex-1 rounded-lg border border-black/10 px-3 text-[12.5px] outline-none focus:border-red-400" />
              <button
                onClick={async () => {
                  if (isAdmin) {
                    await run((p) => base44.functions.invoke('adminOps', p), { action: 'cancel_job', job_id: id, reason: cancelReason }, 'Job cancelled.', 'cancel');
                  } else {
                    await workflow('cancel', { reason: cancelReason });
                  }
                  setCancelOpen(false);
                  setCancelReason('');
                }}
                disabled={!cancelReason || busy === 'cancel'}
                className="rounded-full bg-red-600 px-4 py-2.5 text-[12px] font-semibold text-white disabled:opacity-50"
              >
                Confirm cancellation
              </button>
            </div>
          </div>
        )}

        {disputeOpen && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
            <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-amber-900"><AlertTriangle className="h-4 w-4" /> Open a dispute</p>
            <div className="mt-2 grid gap-2">
              <select value={disputeForm.complaint_type} onChange={(e) => setDisputeForm((f) => ({ ...f, complaint_type: e.target.value }))} className="h-10 rounded-lg border border-black/10 bg-white px-3 text-[12.5px] outline-none focus:border-amber-400">
                <option value="work_quality">Work quality</option>
                <option value="no_show">No show</option>
                <option value="late_arrival">Late arrival</option>
                <option value="safety">Safety concern</option>
                <option value="fraud">Fraud or fake documents</option>
                <option value="unprofessional">Unprofessional conduct</option>
                <option value="refund">Refund request</option>
                <option value="other">Something else</option>
              </select>
              <input value={disputeForm.reason} onChange={(e) => setDisputeForm((f) => ({ ...f, reason: e.target.value }))} placeholder="Reason" className="h-10 rounded-lg border border-black/10 px-3 text-[12.5px] outline-none focus:border-amber-400" />
              <textarea rows={3} value={disputeForm.details} onChange={(e) => setDisputeForm((f) => ({ ...f, details: e.target.value }))} placeholder="What happened?" className="rounded-lg border border-black/10 p-2.5 text-[12.5px] outline-none focus:border-amber-400" />
              <label className="inline-flex w-fit cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-amber-900/70">
                {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                {uploading ? 'Uploading...' : `Attach evidence (${disputeForm.photos.length})`}
                <input type="file" multiple accept="image/*,.pdf" onChange={uploadDispute} className="hidden" disabled={uploading} />
              </label>
              <button
                onClick={async () => { await workflow('dispute', disputeForm); setDisputeOpen(false); setDisputeForm({ complaint_type: 'work_quality', reason: '', details: '', photos: [] }); }}
                disabled={!disputeForm.reason}
                className="w-fit rounded-full bg-amber-600 px-4 py-2.5 text-[12px] font-semibold text-white disabled:opacity-50"
              >
                Submit dispute
              </button>
            </div>
          </div>
        )}
      </div>

      <CustomerPolicyPanel compliance={policies} loading={policyLoading} />

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="space-y-5">
          <section className="rounded-xl border border-black/10 bg-white p-5">
            <p className="font-display text-[15px] font-extrabold">Job details</p>
            <p className="mt-2 whitespace-pre-line text-[13px] leading-relaxed text-brand-ink/65">{job.description}</p>
            {job.instructions && (
              <div className="mt-4">
                <p className="text-[10.5px] uppercase tracking-wider text-brand-ink/40">Additional instructions</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-brand-ink/60">{job.instructions}</p>
              </div>
            )}
            {job.required_skills?.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {job.required_skills.map((s) => <span key={s} className="rounded-full bg-brand-mist px-2.5 py-1 text-[11px] text-brand-ink/60">{s}</span>)}
              </div>
            )}
            <div className="mt-4">
              <PrivateFiles uris={job.photos || []} label="Customer photos" emptyText="No customer photos attached." />
            </div>
            {job.completion_photos?.length > 0 && (
              <div className="mt-4">
                <PrivateFiles uris={job.completion_photos} label="Completion photos" />
              </div>
            )}
            {job.completion_notes && (
              <div className="mt-4 rounded-lg bg-brand-mist/60 p-3">
                <p className="text-[10.5px] uppercase tracking-wider text-brand-ink/40">Worker completion notes</p>
                <p className="mt-1 text-[12.5px] text-brand-ink/65">{job.completion_notes}</p>
              </div>
            )}
          </section>

          <section className="rounded-xl border border-black/10 bg-white p-5">
            <p className="font-display text-[15px] font-extrabold">Progress</p>
            <div className="mt-3 space-y-2">
              {TIMELINE.map((s, i) => {
                const done = activeIndex >= i || ['paid'].includes(job.status);
                return (
                  <div key={s} className="flex items-center gap-2.5">
                    <span className={`flex h-5 w-5 items-center justify-center rounded-full ${done ? 'bg-brand-orange text-white' : 'border border-black/15 text-brand-ink/30'}`}>
                      {done ? <CheckCircle2 className="h-3 w-3" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
                    </span>
                    <span className={`text-[12px] capitalize ${done ? 'font-semibold text-brand-black' : 'text-brand-ink/40'}`}>{s.replace(/_/g, ' ')}</span>
                  </div>
                );
              })}
              {job.status === 'cancelled' && <p className="rounded-lg bg-red-50 px-3 py-2 text-[11.5px] text-red-700">Cancelled: {job.cancellation_reason}</p>}
              {job.status === 'disputed' && <p className="rounded-lg bg-amber-50 px-3 py-2 text-[11.5px] text-amber-800">This job is in dispute. A GIG administrator will review it.</p>}
            </div>
          </section>

          {(isCustomer || isAdmin) && (
            <section className="rounded-xl border border-black/10 bg-white p-5">
              <div className="flex items-center justify-between">
                <p className="font-display text-[15px] font-extrabold">Applicants</p>
                <span className="text-[11px] text-brand-ink/45">{applications.length} total</span>
              </div>
              <div className="mt-3 space-y-2">
                {applications.length === 0 && <p className="text-[12px] text-brand-ink/45">No applications yet. Qualified workers are notified when a job is posted.</p>}
                {applications.map((a) => (
                  <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-black/10 p-3">
                    <div className="flex items-center gap-2.5">
                      {a.worker_photo ? <img src={a.worker_photo} alt={a.worker_name} className="h-9 w-9 rounded-full object-cover" /> : <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-mist text-[12px] font-bold">{a.worker_name?.slice(0, 1)}</span>}
                      <div>
                        <p className="text-[12.5px] font-semibold">{a.worker_name}</p>
                        <div className="flex items-center gap-2"><Stars value={a.worker_rating} /><span className="text-[11px] text-brand-ink/45">{money(a.quote)}</span></div>
                        {a.message && <p className="mt-0.5 max-w-[320px] text-[11px] text-brand-ink/50">{a.message}</p>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={a.status} />
                      {isCustomer && !job.assigned_worker_id && a.status === 'pending' && (
                        <button onClick={() => selectWorker(a.id)} disabled={busy === `select-${a.id}`} className="rounded-full bg-brand-orange px-3 py-1.5 text-[11px] font-semibold text-white disabled:opacity-60">
                          {busy === `select-${a.id}` ? 'Selecting...' : 'Select'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {reviews.length > 0 && (
            <section className="rounded-xl border border-black/10 bg-white p-5">
              <p className="font-display text-[15px] font-extrabold">Reviews on this job</p>
              <div className="mt-3 space-y-2">
                <ReviewList reviews={reviews} currentUserId={user?.id} canReport={isCustomer || isWorker} onReported={load} />
              </div>
            </section>
          )}
        </div>

        <div className="space-y-4">
          <section className="rounded-xl border border-black/10 bg-white p-5">
            <p className="font-display text-[15px] font-extrabold">Worker</p>
            {worker ? (
              <div className="mt-3">
                <div className="flex items-center gap-2.5">
                  {worker.photo_url ? <img src={worker.photo_url} alt={worker.full_name} className="h-11 w-11 rounded-full object-cover" /> : <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-black text-white">{worker.full_name?.slice(0, 1)}</span>}
                  <div>
                    <Link to={`/worker/${worker.id}`} className="text-[13px] font-semibold hover:text-brand-orange">{worker.full_name}</Link>
                    <div className="flex items-center gap-1"><Stars value={worker.rating} /><span className="text-[11px] text-brand-ink/45">({worker.review_count || 0})</span></div>
                  </div>
                </div>
                <p className="mt-2 inline-flex items-center gap-1 text-[11px] text-emerald-700"><ShieldCheck className="h-3.5 w-3.5" /> Verified worker</p>
                {worker.trades?.length > 0 && <p className="mt-1 text-[11.5px] text-brand-ink/55">{worker.trades.join(' · ')}</p>}
              </div>
            ) : (
              <p className="mt-2 text-[12px] leading-relaxed text-brand-ink/50">{job.assigned_worker_name ? `${job.assigned_worker_name} is assigned.` : 'No worker assigned yet. Applications appear on the left.'}</p>
            )}
            {booking && (
              <div className="mt-4 rounded-lg bg-brand-mist/60 p-3">
                <p className="text-[10.5px] uppercase tracking-wider text-brand-ink/40">Booking</p>
                <p className="mt-1 text-[12px] font-semibold">{formatDate(booking.scheduled_start, true)}</p>
                <p className="text-[11px] text-brand-ink/50">to {formatDate(booking.scheduled_end, true)}</p>
                <div className="mt-1.5"><StatusBadge status={booking.status} /></div>
              </div>
            )}
          </section>

          <section className="rounded-xl border border-black/10 bg-white p-5">
            <p className="font-display text-[15px] font-extrabold">Payment</p>
            <div className="mt-2 space-y-1.5 text-[12px]">
              <div className="flex justify-between"><span className="text-brand-ink/55">Job total</span><span className="font-semibold">{money(job.quoted_amount || job.budget)}</span></div>
              {(isWorker || isAdmin) && job.commission_amount !== undefined && (
                <>
                  <div className="flex justify-between"><span className="text-brand-ink/55">GIG commission ({job.commission_rate}%)</span><span className="font-semibold text-brand-orange">{money(job.commission_amount)}</span></div>
                  <div className="flex justify-between border-t border-black/10 pt-1.5"><span className="text-brand-ink/55">Worker earnings</span><span className="font-semibold">{money(job.worker_earnings)}</span></div>
                </>
              )}
              <div className="flex items-center justify-between pt-1.5"><span className="text-brand-ink/55">Payment status</span><StatusBadge status={job.payment_status} /></div>
            </div>
            <p className="mt-3 text-[10.5px] leading-relaxed text-brand-ink/40">Payments are processed by Base44 Payments. GIG never stores card numbers.</p>
          </section>

          <section>
            <p className="mb-2 font-display text-[15px] font-extrabold">Messages</p>
            <JobChat jobId={job.id} />
          </section>
        </div>
      </div>
    </div>
  );
}