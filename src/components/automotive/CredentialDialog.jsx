import { useState } from 'react';
import { Loader2, Upload, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';

export default function CredentialDialog({ requirement, onClose, onSaved }) {
  const [form, setForm] = useState({ license_number: '', issuing_authority: '', expiration_date: '', insurer_name: '', policy_number: '', coverage_amount: '' });
  const [fileUri, setFileUri] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const isInsurance = requirement.requirement_type === 'insurance';

  const upload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const res = await base44.integrations.Core.UploadPrivateFile({ file });
      setFileUri(res.file_uri);
    } catch (e) {
      setError('Could not upload that file. Try a smaller PDF or image.');
    } finally {
      event.target.value = '';
    }
  };

  const submit = async () => {
    if (!fileUri) { setError('Attach the document for review.'); return; }
    setBusy(true);
    setError('');
    try {
      const res = await base44.functions.invoke('autoComplianceOps', {
        action: 'submit_credential',
        rule_id: requirement.rule_id,
        service: requirement.service,
        file_uri: fileUri,
        ...form,
      });
      if (res.data?.error) { setError(res.data.error); return; }
      onSaved();
    } catch (e) {
      setError(e.response?.data?.error || 'Could not submit this credential.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg rounded-xl bg-white p-5 shadow-xl">
        <div className="flex items-start justify-between">
          <div>
            <p className="font-display text-[15px] font-extrabold">{requirement.label}</p>
            <p className="mt-1 text-[11.5px] text-brand-ink/55">Upload the document for GIG review. It stays pending until an administrator approves it.</p>
          </div>
          <button type="button" onClick={onClose} className="text-brand-ink/40"><X className="h-4 w-4" /></button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="text-[11.5px] font-medium text-brand-ink/60">Document (stored privately)</label>
            <label className="mt-1 flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-black/20 px-3 text-[12px] text-brand-ink/60">
              <Upload className="h-3.5 w-3.5" />
              {fileUri ? 'Document attached' : 'Choose a PDF or image'}
              <input type="file" accept="image/*,.pdf" onChange={upload} className="hidden" />
            </label>
          </div>
          <div>
            <label className="text-[11.5px] font-medium text-brand-ink/60">License / certificate number</label>
            <input value={form.license_number} onChange={(e) => update('license_number', e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-black/10 px-3 text-[12.5px] outline-none focus:border-brand-orange" />
          </div>
          <div>
            <label className="text-[11.5px] font-medium text-brand-ink/60">Issuing authority</label>
            <input value={form.issuing_authority} onChange={(e) => update('issuing_authority', e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-black/10 px-3 text-[12.5px] outline-none focus:border-brand-orange" />
          </div>
          {requirement.expiration_required && (
            <div>
              <label className="text-[11.5px] font-medium text-brand-ink/60">Expiration date</label>
              <input type="date" value={form.expiration_date} onChange={(e) => update('expiration_date', e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-black/10 px-3 text-[12.5px] outline-none focus:border-brand-orange" />
            </div>
          )}
          {isInsurance && (
            <>
              <div>
                <label className="text-[11.5px] font-medium text-brand-ink/60">Insurer</label>
                <input value={form.insurer_name} onChange={(e) => update('insurer_name', e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-black/10 px-3 text-[12.5px] outline-none focus:border-brand-orange" />
              </div>
              <div>
                <label className="text-[11.5px] font-medium text-brand-ink/60">Policy number</label>
                <input value={form.policy_number} onChange={(e) => update('policy_number', e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-black/10 px-3 text-[12.5px] outline-none focus:border-brand-orange" />
              </div>
            </>
          )}
        </div>

        {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-[11.5px] text-red-700">{error}</p>}

        <div className="mt-4 flex items-center gap-2">
          <button type="button" onClick={submit} disabled={busy} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-black px-3.5 text-[12px] font-semibold text-white disabled:opacity-40">
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Submit for review
          </button>
          <button type="button" onClick={onClose} className="h-9 rounded-lg border border-black/10 px-3.5 text-[12px] font-semibold text-brand-ink/60">Cancel</button>
        </div>
      </div>
    </div>
  );
}