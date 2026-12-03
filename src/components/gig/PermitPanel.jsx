import { useState } from 'react';
import { ShieldCheck, ShieldAlert, Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';

const LABELS = {
  not_required: 'No permit required',
  required: 'Permit required, not submitted',
  submitted: 'Permit submitted, awaiting GIG review',
  verified: 'Permit verified',
  rejected: 'Permit rejected',
};

export default function PermitPanel({ job, isCustomer, onDone }) {
  const [number, setNumber] = useState(job.permit_number || '');
  const [authority, setAuthority] = useState(job.permit_authority || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!job.permit_required) return null;

  const verified = job.permit_status === 'verified';

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await base44.functions.invoke('jobWorkflow', {
        action: 'submit_permit',
        job_id: job.id,
        permit_number: number,
        permit_authority: authority,
      });
      if (res.data?.error) throw new Error(res.data.error);
      await onDone();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`mt-4 rounded-xl border px-4 py-3 ${verified ? 'border-emerald-200 bg-emerald-50/60' : 'border-amber-200 bg-amber-50/70'}`}>
      <div className="flex items-start gap-2">
        {verified ? <ShieldCheck className="mt-0.5 h-4 w-4 text-emerald-600" /> : <ShieldAlert className="mt-0.5 h-4 w-4 text-amber-600" />}
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-semibold">Permit · {LABELS[job.permit_status] || job.permit_status}</p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-brand-ink/65">
            {verified
              ? 'GIG verified this permit. Work can proceed.'
              : 'Work cannot be booked or started until GIG verifies the permit.'}
            {job.permit_number ? ` Permit ${job.permit_number}${job.permit_authority ? ` · ${job.permit_authority}` : ''}.` : ''}
          </p>
          {isCustomer && !verified && (
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <input value={number} onChange={(e) => setNumber(e.target.value)} placeholder="Permit number" className="h-10 w-full rounded-lg border border-black/10 bg-white px-3 text-[12.5px] outline-none focus:border-brand-orange" />
              <input value={authority} onChange={(e) => setAuthority(e.target.value)} placeholder="Issuing city or county" className="h-10 w-full rounded-lg border border-black/10 bg-white px-3 text-[12.5px] outline-none focus:border-brand-orange" />
              <button onClick={submit} disabled={busy} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-black px-3 py-2 text-[11.5px] font-semibold text-white disabled:opacity-60 sm:col-span-2">
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} Submit permit for review
              </button>
              {error && <p className="text-[11px] text-red-600 sm:col-span-2">{error}</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}