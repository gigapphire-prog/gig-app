import { useState } from 'react';
import { Loader2, ShieldAlert } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import StatusBadge from '@/components/gig/StatusBadge';
import Stars from '@/components/gig/Stars';
import { formatDate } from '@/lib/gig';

// One reported review, with the administrator's decision.
export default function ReviewReportCard({ report, onDecided }) {
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const decide = async (decision) => {
    setBusy(decision);
    setError('');
    setMessage('');
    try {
      const res = await base44.functions.invoke('reviewOps', { action: 'admin_moderate', report_id: report.id, decision, notes });
      if (res.data?.error) throw new Error(res.data.error);
      setMessage(decision === 'upheld' ? 'Report upheld and the review hidden.' : 'Report dismissed and the review kept.');
      setNotes('');
      onDecided?.();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="rounded-xl border border-black/10 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 text-[12.5px] font-semibold"><ShieldAlert className="h-3.5 w-3.5 text-red-600" /> {String(report.reason || 'other').replace(/_/g, ' ')}</p>
          <p className="mt-0.5 text-[10.5px] text-brand-ink/45">Reported by {report.reported_by_name || 'a participant'} ({report.reported_by_role}) · {formatDate(report.created_date)}</p>
        </div>
        <StatusBadge status={report.status} />
      </div>

      <div className="mt-2 rounded-lg border border-black/10 bg-brand-mist/40 p-2.5">
        <div className="flex items-center justify-between">
          <p className="text-[11.5px] font-semibold">{report.review_author_name || 'Review author'}</p>
          <Stars value={report.review_rating} />
        </div>
        <p className="mt-1 text-[11.5px] text-brand-ink/60">{report.review_comment || 'No written feedback.'}</p>
        <p className="mt-1 text-[10px] text-brand-ink/35">{report.job_title || 'Job'}</p>
      </div>

      {report.details && <p className="mt-2 text-[11.5px] leading-relaxed text-brand-ink/60">Reporter says: {report.details}</p>}

      {report.status === 'open' ? (
        <div className="mt-3 border-t border-black/5 pt-3">
          <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Reasoning for the decision" className="h-9 w-full rounded-lg border border-black/10 px-2.5 text-[11.5px] outline-none focus:border-brand-orange" />
          {error && <p className="mt-1 text-[11px] text-red-600">{error}</p>}
          {message && <p className="mt-1 text-[11px] text-emerald-700">{message}</p>}
          <div className="mt-2 flex gap-2">
            <button onClick={() => decide('upheld')} disabled={busy} className="rounded-full bg-red-600 px-3.5 py-2 text-[11px] font-semibold text-white disabled:opacity-50">
              {busy === 'upheld' ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Uphold and hide review'}
            </button>
            <button onClick={() => decide('dismissed')} disabled={busy} className="rounded-full border border-black/10 px-3.5 py-2 text-[11px] font-semibold text-brand-ink/60 disabled:opacity-50">Dismiss report</button>
          </div>
        </div>
      ) : (
        <p className="mt-2 rounded-lg bg-brand-mist/60 px-2.5 py-1.5 text-[10.5px] text-brand-ink/55">
          {report.status === 'upheld' ? 'Upheld' : 'Dismissed'} by {report.reviewed_by || 'GIG'} · {report.resolution_notes}
        </p>
      )}
    </div>
  );
}