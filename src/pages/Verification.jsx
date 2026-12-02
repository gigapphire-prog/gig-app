import { useEffect, useState } from 'react';
import { ShieldCheck, Upload, Loader2, FileCheck2, Clock, AlertTriangle, CheckCircle2, BadgeCheck } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import PageHead from '@/components/gig/PageHead';
import StatusBadge from '@/components/gig/StatusBadge';
import PrivateFiles from '@/components/gig/PrivateFiles';
import StateSelect from '@/components/gig/StateSelect';
import CredentialExpiry from '@/components/gig/CredentialExpiry';
import { formatDate } from '@/lib/gig';

export default function Verification() {
  const { user } = useAuth();
  const [worker, setWorker] = useState(null);
  const [trades, setTrades] = useState([]);
  const [credentials, setCredentials] = useState([]);
  const [records, setRecords] = useState([]);
  const [rules, setRules] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ trade: '', credential_type: 'license', license_number: '', classification: '', issuing_authority: '', state: '', expiration_date: '', insurer_name: '', policy_number: '', coverage_amount: '', coverage_type: 'general_liability' });
  const [fileUri, setFileUri] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(null);
  const [agreeBusy, setAgreeBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    base44.entities.AgreementAcceptance.filter({ user_id: user.id, agreement_type: 'worker_terms' })
      .then((res) => setTermsAccepted((res.items || []).length > 0))
      .catch(() => setTermsAccepted(false));
  }, [user]);

  const acceptTerms = async () => {
    setAgreeBusy(true);
    setError('');
    try {
      const acceptedAt = new Date().toISOString();
      await base44.entities.AgreementAcceptance.bulkCreate(['worker_terms', 'cancellation_policy'].map((type) => ({
        user_id: user.id,
        user_email: user.email,
        user_name: worker?.full_name || user.full_name || user.email,
        role: 'worker',
        agreement_type: type,
        version: '1.0',
        accepted_at: acceptedAt,
        state: worker?.state || '',
        trade: (worker?.trades || []).join(', '),
      })));
      setTermsAccepted(true);
      setMessage('Worker terms and cancellation policy accepted and recorded.');
    } catch (e) {
      setError('Could not record your acceptance. Try again.');
    } finally {
      setAgreeBusy(false);
    }
  };

  const load = async () => {
    const p = await base44.entities.WorkerProfile.filter({ user_id: user.id });
    const profile = (p.items || [])[0] || null;
    setWorker(profile);
    if (profile) {
      const [c, r] = await Promise.all([
        base44.entities.WorkerCredential.filter({ worker_id: profile.id }, { sort: '-created_date' }),
        base44.entities.VerificationRecord.filter({ worker_id: profile.id }, { sort: '-created_date' }),
      ]);
      setCredentials(c.items || []);
      setRecords(r.items || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!user) return;
    base44.entities.TradeCategory.filter({ active: true }, { sort: 'sort_order' }).then((page) => setTrades(page.items || []));
    base44.entities.StateTradeRule.list().then((rows) => setRules(Array.isArray(rows) ? rows : (rows?.items || [])));
    base44.entities.PlatformSettings.list().then((rows) => setSettings((Array.isArray(rows) ? rows[0] : (rows?.items || [])[0]) || null));
    load();
  }, [user]);

  const upload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await base44.integrations.Core.UploadPrivateFile({ file });
      setFileUri(res.file_uri);
    } catch (e) {
      setError('Could not upload that document.');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const addCredential = async (e) => {
    e.preventDefault();
    if (!worker) return;
    setSaving(true);
    setError('');
    setMessage('');
    try {
      await base44.entities.WorkerCredential.create({
        worker_id: worker.id,
        worker_email: user.email,
        trade: form.trade,
        credential_type: form.credential_type,
        license_number: form.license_number,
        classification: form.classification,
        issuing_authority: form.issuing_authority,
        state: form.state,
        expiration_date: form.expiration_date || null,
        file_uri: fileUri,
        status: 'pending',
        insurer_name: form.credential_type === 'insurance' ? form.insurer_name : '',
        policy_number: form.credential_type === 'insurance' ? form.policy_number : '',
        coverage_amount: form.credential_type === 'insurance' && form.coverage_amount ? Number(form.coverage_amount) : null,
        coverage_type: form.credential_type === 'insurance' ? form.coverage_type : null,
      });
      setForm({ trade: '', credential_type: 'license', license_number: '', classification: '', issuing_authority: '', state: '', expiration_date: '', insurer_name: '', policy_number: '', coverage_amount: '', coverage_type: 'general_liability' });
      setFileUri('');
      setMessage('Credential submitted for review.');
      await load();
    } catch (err) {
      setError(err.message || 'Could not save the credential');
    } finally {
      setSaving(false);
    }
  };

  const uploadId = async (event) => {
    const file = event.target.files?.[0];
    if (!file || !worker) return;
    setUploading(true);
    try {
      const res = await base44.integrations.Core.UploadPrivateFile({ file });
      await base44.entities.VerificationRecord.create({
        worker_id: worker.id,
        worker_email: user.email,
        worker_name: worker.full_name,
        type: 'identity',
        status: 'pending',
        document_uri: res.file_uri,
        notes: 'Identity document uploaded',
      });
      setMessage('Identification uploaded for review.');
      await load();
    } catch (e) {
      setError('Could not upload identification.');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const submitForReview = async () => {
    if (!worker) return;
    setSubmitting(true);
    setError('');
    try {
      await base44.entities.WorkerProfile.update(worker.id, { verification_status: 'pending' });
      setMessage('Verification submitted. A GIG administrator will review your documents.');
      await load();
    } catch (err) {
      setError(err.message || 'Could not submit for review');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="h-64 animate-pulse rounded-xl bg-white" />;

  if (!worker) {
    return (
      <div className="mx-auto max-w-xl rounded-xl border border-black/10 bg-white p-8 text-center">
        <p className="font-display text-lg font-extrabold">Create your worker profile first</p>
        <p className="mt-2 text-[12.5px] text-brand-ink/55">Verification is attached to a worker profile.</p>
        <a href="/worker-profile" className="mt-4 inline-flex rounded-full bg-brand-orange px-5 py-2.5 text-[12.5px] font-semibold text-white">Open worker profile</a>
      </div>
    );
  }

  const statusCopy = {
    not_submitted: 'Submit your identification and trade credentials to start the review.',
    pending: 'Your documents are with a GIG administrator. You can browse work but cannot accept jobs until approved.',
    approved: 'Your verification is approved. You can accept jobs that match your trades and credentials.',
    rejected: 'Your verification was not approved. Review the notes and submit updated documents.',
    expired: 'A credential on file has expired. Upload the renewed document to restore access.',
    suspended: 'Your worker account is suspended. Contact GIG support for details.',
  };

  const serviceStates = worker.service_states?.length ? worker.service_states : (worker.state ? [worker.state] : []);

  // A trade only needs a credential where the state rule for that trade says so.
  const ruleRequirements = {};
  rules
    .filter((r) => r.trade && serviceStates.includes(r.state_abbr))
    .forEach((r) => {
      const types = Array.from(new Set([
        ...(Array.isArray(r.required_credential_types) ? r.required_credential_types : []),
        ...(r.license_required ? ['license'] : []),
        ...(r.certification_required ? ['certification'] : []),
        ...(r.insurance_required ? ['insurance'] : []),
        ...(r.business_registration_required ? ['business'] : []),
      ].filter(Boolean)));
      if (!types.length) return;
      const entry = ruleRequirements[r.trade] || { label: '', states: [] };
      entry.states = Array.from(new Set([...entry.states, r.state_abbr]));
      entry.label = r.license_name || r.certification_name || entry.label;
      ruleRequirements[r.trade] = entry;
    });

  const requiredTrades = (worker.trades || [])
    .map((name) => {
      const fromRules = ruleRequirements[name];
      const category = trades.find((t) => t.name === name);
      const licenseForAll = Boolean(settings?.require_license_all_trades);
      if (!fromRules && !category?.requires_license && !licenseForAll) return null;
      return {
        name,
        label: fromRules?.label || category?.required_credential_label || `${name} contractor license`,
        states: fromRules?.states || serviceStates,
      };
    })
    .filter(Boolean);

  return (
    <div className="mx-auto max-w-4xl">
      <PageHead eyebrow="Verification center" title="Verification & credentials" subtitle="Upload identification and trade licensing. An administrator reviews every submission — uploading a document does not approve it." />

      <div className={`mb-5 rounded-xl border p-5 ${worker.verification_status === 'approved' ? 'border-emerald-200 bg-emerald-50' : worker.verification_status === 'rejected' ? 'border-red-200 bg-red-50' : 'border-amber-200 bg-amber-50'}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            {worker.verification_status === 'approved' ? <ShieldCheck className="mt-0.5 h-5 w-5 text-emerald-600" /> : <Clock className="mt-0.5 h-5 w-5 text-amber-600" />}
            <div>
              <div className="flex items-center gap-2"><p className="text-[13px] font-semibold">Verification status</p><StatusBadge status={worker.verification_status} /></div>
              <p className="mt-1 max-w-[560px] text-[11.5px] leading-relaxed text-brand-ink/65">{statusCopy[worker.verification_status]}</p>
              {worker.verification_notes && <p className="mt-1.5 rounded-lg bg-white/70 px-2.5 py-1.5 text-[11px] text-brand-ink/70">Reviewer note: {worker.verification_notes}</p>}
            </div>
          </div>
          <button onClick={submitForReview} disabled={submitting || ['pending', 'approved'].includes(worker.verification_status)} className="rounded-full bg-brand-black px-4 py-2.5 text-[12px] font-semibold text-white disabled:opacity-40">
            {submitting ? 'Submitting...' : 'Submit for review'}
          </button>
        </div>
      </div>

      {requiredTrades.length > 0 && (
        <div className="mb-5 rounded-xl border border-black/10 bg-white p-5">
          <p className="flex items-center gap-2 text-[13px] font-semibold"><AlertTriangle className="h-4 w-4 text-brand-orange" /> Credentials required for your trades</p>
          <div className="mt-2 space-y-1.5">
            {requiredTrades.map((t) => {
              const approved = credentials.some((c) => c.trade === t.name && c.status === 'approved' && (!c.state || t.states.includes(c.state)));
              return (
                <div key={t.name} className="flex items-center justify-between rounded-lg bg-brand-mist/60 px-3 py-2 text-[12px]">
                  <span>{t.name} — {t.label}{t.states.length ? ` (${t.states.join(', ')})` : ''}</span>
                  <span className={approved ? 'font-semibold text-emerald-700' : 'font-semibold text-amber-700'}>{approved ? 'Approved credential on file' : 'Credential needed'}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <section className={`mb-5 rounded-xl border p-5 ${termsAccepted ? 'border-emerald-200 bg-emerald-50/50' : 'border-amber-200 bg-amber-50/50'}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-[620px]">
            <p className="flex items-center gap-2 font-display text-[15px] font-extrabold">
              {termsAccepted ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <AlertTriangle className="h-4 w-4 text-amber-600" />}
              Worker terms & cancellation policy
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-brand-ink/60">
              {termsAccepted
                ? 'Accepted and on file. GIG support can review your acceptance record at any time.'
                : 'You must accept the GIG worker terms and the cancellation policy before you can take jobs. A cancellation fee is only ever applied where state law allows it.'}
            </p>
          </div>
          {!termsAccepted && (
            <button onClick={acceptTerms} disabled={agreeBusy} className="inline-flex items-center gap-1.5 rounded-full bg-brand-orange px-4 py-2.5 text-[12px] font-semibold text-white disabled:opacity-60">
              {agreeBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ShieldCheck className="h-3.5 w-3.5" />} Accept terms
            </button>
          )}
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="rounded-xl border border-black/10 bg-white p-5">
          <p className="font-display text-[15px] font-extrabold">Add a credential</p>
          <form onSubmit={addCredential} className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-[12px] font-medium text-brand-ink/60">Trade</label>
              <select required value={form.trade} onChange={(e) => setForm((f) => ({ ...f, trade: e.target.value }))} className="mt-1 h-10 w-full rounded-lg border border-black/10 bg-white px-3 text-[12.5px] outline-none focus:border-brand-orange">
                <option value="">Select trade</option>
                {trades.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[12px] font-medium text-brand-ink/60">Credential type</label>
              <select value={form.credential_type} onChange={(e) => setForm((f) => ({ ...f, credential_type: e.target.value }))} className="mt-1 h-10 w-full rounded-lg border border-black/10 bg-white px-3 text-[12.5px] outline-none focus:border-brand-orange">
                {['license', 'certification', 'insurance', 'business'].map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            {form.credential_type === 'insurance' && (
              <>
                <div>
                  <label className="text-[12px] font-medium text-brand-ink/60">Coverage type</label>
                  <select value={form.coverage_type} onChange={(e) => setForm((f) => ({ ...f, coverage_type: e.target.value }))} className="mt-1 h-10 w-full rounded-lg border border-black/10 bg-white px-3 text-[12.5px] outline-none focus:border-brand-orange">
                    <option value="general_liability">General liability</option>
                    <option value="professional_liability">Professional liability</option>
                    <option value="commercial_auto">Commercial auto</option>
                    <option value="workers_comp">Workers compensation</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="text-[12px] font-medium text-brand-ink/60">Insurer</label>
                  <input value={form.insurer_name} onChange={(e) => setForm((f) => ({ ...f, insurer_name: e.target.value }))} placeholder="Insurance company" className="mt-1 h-10 w-full rounded-lg border border-black/10 px-3 text-[12.5px] outline-none focus:border-brand-orange" />
                </div>
                <div>
                  <label className="text-[12px] font-medium text-brand-ink/60">Policy number</label>
                  <input value={form.policy_number} onChange={(e) => setForm((f) => ({ ...f, policy_number: e.target.value }))} className="mt-1 h-10 w-full rounded-lg border border-black/10 px-3 text-[12.5px] outline-none focus:border-brand-orange" />
                </div>
                <div>
                  <label className="text-[12px] font-medium text-brand-ink/60">Coverage amount (USD)</label>
                  <input type="number" min="0" value={form.coverage_amount} onChange={(e) => setForm((f) => ({ ...f, coverage_amount: e.target.value }))} placeholder="e.g. 1000000" className="mt-1 h-10 w-full rounded-lg border border-black/10 px-3 text-[12.5px] outline-none focus:border-brand-orange" />
                </div>
              </>
            )}
            <div>
              <label className="text-[12px] font-medium text-brand-ink/60">License / certificate number</label>
              <input value={form.license_number} onChange={(e) => setForm((f) => ({ ...f, license_number: e.target.value }))} className="mt-1 h-10 w-full rounded-lg border border-black/10 px-3 text-[12.5px] outline-none focus:border-brand-orange" />
            </div>
            <div>
              <label className="text-[12px] font-medium text-brand-ink/60">Classification</label>
              <input value={form.classification} onChange={(e) => setForm((f) => ({ ...f, classification: e.target.value }))} placeholder="e.g. Residential" className="mt-1 h-10 w-full rounded-lg border border-black/10 px-3 text-[12.5px] outline-none focus:border-brand-orange" />
            </div>
            <div>
              <label className="text-[12px] font-medium text-brand-ink/60">Issuing authority</label>
              <input value={form.issuing_authority} onChange={(e) => setForm((f) => ({ ...f, issuing_authority: e.target.value }))} placeholder="State licensing board" className="mt-1 h-10 w-full rounded-lg border border-black/10 px-3 text-[12.5px] outline-none focus:border-brand-orange" />
            </div>
            <div>
              <label className="text-[12px] font-medium text-brand-ink/60">State this credential covers</label>
              <div className="mt-1">
                <StateSelect value={form.state} onChange={(v) => setForm((f) => ({ ...f, state: v }))} className="h-10 text-[12.5px]" placeholder="Select state" />
              </div>
            </div>
            <div>
              <label className="text-[12px] font-medium text-brand-ink/60">Expiration date</label>
              <input type="date" value={form.expiration_date} onChange={(e) => setForm((f) => ({ ...f, expiration_date: e.target.value }))} className="mt-1 h-10 w-full rounded-lg border border-black/10 px-3 text-[12.5px] outline-none focus:border-brand-orange" />
            </div>
            <div className="sm:col-span-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-black/20 px-3 py-2 text-[11.5px] font-medium text-brand-ink/60">
                {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />} {fileUri ? 'Document attached' : 'Attach document'}
                <input type="file" accept="image/*,.pdf" className="hidden" onChange={upload} disabled={uploading} />
              </label>
              <p className="mt-1 text-[10.5px] text-brand-ink/40">Documents are stored privately and visible only to you and GIG reviewers.</p>
            </div>
            {error && <p className="sm:col-span-2 rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}
            {message && <p className="sm:col-span-2 rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">{message}</p>}
            <button type="submit" disabled={saving || !form.trade} className="sm:col-span-2 rounded-full bg-brand-orange px-5 py-2.5 text-[12.5px] font-semibold text-white disabled:opacity-50">
              {saving ? 'Saving...' : 'Add credential'}
            </button>
          </form>
        </section>

        <div className="space-y-5">
          <section className="rounded-xl border border-black/10 bg-white p-5">
            <p className="flex items-center gap-2 font-display text-[15px] font-extrabold"><BadgeCheck className="h-4 w-4 text-brand-orange" /> Identity</p>
            <p className="mt-2 text-[12px] leading-relaxed text-brand-ink/55">Upload a government-issued ID. Identity documents are stored privately.</p>
            <label className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-black/10 px-4 py-2.5 text-[11.5px] font-semibold">
              {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />} Upload ID
              <input type="file" accept="image/*,.pdf" className="hidden" onChange={uploadId} disabled={uploading} />
            </label>
          </section>

          <section className="rounded-xl border border-black/10 bg-white p-5">
            <p className="font-display text-[15px] font-extrabold">Review history</p>
            <div className="mt-3 space-y-2">
              {records.length === 0 && <p className="text-[12px] text-brand-ink/45">No verification records yet.</p>}
              {records.map((r) => (
                <div key={r.id} className="rounded-lg border border-black/10 p-2.5">
                  <div className="flex items-center justify-between">
                    <p className="text-[12px] font-semibold capitalize">{r.type}</p>
                    <StatusBadge status={r.status} />
                  </div>
                  <p className="mt-1 text-[10.5px] text-brand-ink/45">{formatDate(r.created_date)} {r.reviewed_by ? `· reviewed by ${r.reviewed_by}` : ''}</p>
                  {r.notes && <p className="mt-1 text-[11px] text-brand-ink/55">{r.notes}</p>}
                  {r.document_uri && <div className="mt-1.5"><PrivateFiles uris={[r.document_uri]} label="Document" /></div>}
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      <section className="mt-5 rounded-xl border border-black/10 bg-white p-5">
        <p className="font-display text-[15px] font-extrabold">Credentials on file</p>
        <div className="mt-3 space-y-2">
          {credentials.length === 0 && <p className="text-[12px] text-brand-ink/45">No credentials submitted yet.</p>}
          {credentials.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-black/10 p-3">
              <div>
                <p className="text-[12.5px] font-semibold capitalize">{c.credential_type} · {c.trade}</p>
                <p className="text-[11px] text-brand-ink/50">{c.issuing_authority || 'Authority not provided'}{c.license_number ? ` · #${c.license_number}` : ''}{c.expiration_date ? ` · expires ${formatDate(c.expiration_date)}` : ''}</p>
                {c.review_notes && <p className="mt-1 text-[11px] text-brand-ink/55">Reviewer: {c.review_notes}</p>}
              </div>
              <div className="flex items-center gap-2">
                {c.file_uri && <PrivateFiles uris={[c.file_uri]} label="" />}
                <CredentialExpiry date={c.expiration_date} />
                <StatusBadge status={c.status} />
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center gap-2 rounded-lg bg-brand-mist/60 px-3 py-2 text-[11px] text-brand-ink/55">
          <FileCheck2 className="h-3.5 w-3.5" /> Expired credentials are flagged for renewal. Keep expiration dates current to stay eligible for regulated work.
        </div>
      </section>
    </div>
  );
}