import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, ExternalLink } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import StatusBadge from '@/components/gig/StatusBadge';
import PrivateFiles from '@/components/gig/PrivateFiles';
import DisputeThread from '@/components/dispute/DisputeThread';
import DisputeRefundPanel from '@/components/admin/DisputeRefundPanel';
import { formatDate } from '@/lib/gig';

const STATUSES = [
  ['investigating', 'Investigating'],
  ['resolved_customer', 'Resolved for customer'],
  ['resolved_worker', 'Resolved for worker'],
  ['closed', 'Close dispute'],
];
const DECISIONS = [
  ['no_action', 'No action'],
  ['refund_customer', 'Refund the customer'],
  ['release_worker', 'Release payment to the worker'],
  ['warning_issued', 'Warning issued'],
];

export default function DisputeDetail({ dispute, onChanged }) {
  const [form, setForm] = useState({ status: dispute.status, decision: dispute.decision || 'no_action', notes: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const save = async () => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const res = await base44.functions.invoke('disputeOps', {
        action: 'admin_decide',
        dispute_id: dispute.id,
        status: form.status,
        decision: form.decision,
        notes: form.notes || dispute.resolution_notes || '',
      });
      if (res.data?.error) throw new Error(res.data.error);
      setMessage('Decision recorded and both parties notified.');
      setForm((f) => ({ ...f, notes: '' }));
      onChanged?.();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-black/10 bg-white p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-display text-[15px] font-extrabold">{dispute.job_title || 'Disputed job'}</p>
              <StatusBadge status={dispute.status} />
            </div>
            <p className="mt-1 text-[11px] text-brand-ink/50">
              {String(dispute.complaint_type || 'other').replace(/_/g, ' ')} · raised by {dispute.raised_by_name || 'participant'} ({dispute.raised_by_role}) · {formatDate(dispute.created_date)}
            </p>
          </div>
          <Link to={`/jobs/${dispute.job_id}`} className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-orange">Job record <ExternalLink className="h-3 w-3" /></Link>
        </div>
        <p className="mt-3 text-[12.5px] font-medium">{dispute.reason}</p>
        {dispute.details && <p className="mt-1 whitespace-pre-line text-[12px] leading-relaxed text-brand-ink/60">{dispute.details}</p>}
        <div className="mt-3">
          <PrivateFiles uris={dispute.photos || []} label="Evidence from the reporting party" emptyText="No evidence attached to the report." />
        </div>
        {dispute.resolution_notes && (
          <p className="mt-3 rounded-lg bg-brand-mist/70 px-3 py-2 text-[11.5px] text-brand-ink/65">
            Decision by {dispute.resolved_by || 'GIG'}: {dispute.resolution_notes}
          </p>
        )}
      </div>

      <DisputeRefundPanel dispute={dispute} onChanged={onChanged} />

      <div className="rounded-xl border border-black/10 bg-white p-4">
        <p className="font-display text-[14px] font-extrabold">Record a decision</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="h-9 rounded-lg border border-black/10 bg-white px-2.5 text-[11.5px] outline-none focus:border-brand-orange">
            {STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <select value={form.decision} onChange={(e) => setForm({ ...form, decision: e.target.value })} className="h-9 rounded-lg border border-black/10 bg-white px-2.5 text-[11.5px] outline-none focus:border-brand-orange">
            {DECISIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        <textarea rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Findings and reasoning (shared with both parties)" className="mt-2 w-full rounded-lg border border-black/10 px-2.5 py-2 text-[11.5px] outline-none focus:border-brand-orange" />
        {error && <p className="mt-1 text-[11px] text-red-600">{error}</p>}
        {message && <p className="mt-1 text-[11px] text-emerald-700">{message}</p>}
        <button onClick={save} disabled={busy} className="mt-2 rounded-full bg-brand-black px-4 py-2 text-[11px] font-semibold text-white disabled:opacity-50">
          {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Save decision and notify both parties'}
        </button>
        <p className="mt-1.5 text-[10px] text-brand-ink/40">Resolving or closing a dispute requires a written reason. Every decision is written to the audit log.</p>
      </div>

      <DisputeThread disputeId={dispute.id} isAdmin closed={dispute.status === 'closed'} onPosted={onChanged} />
    </div>
  );
}