import { useState } from 'react';
import { Flag, Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';

const REASONS = [
  ['harassment', 'Harassment or threats'],
  ['fake_review', 'Fake or not a real job'],
  ['discrimination', 'Discriminatory language'],
  ['personal_information', 'Shares private information'],
  ['profanity', 'Profanity or abuse'],
  ['conflict_of_interest', 'Conflict of interest'],
  ['other', 'Something else'],
];

export default function ReportReviewDialog({ review, onDone, trigger }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('harassment');
  const [details, setDetails] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  const submit = async () => {
    setSaving(true);
    setError('');
    try {
      const res = await base44.functions.invoke('reviewOps', { action: 'report_review', review_id: review.id, reason, details });
      if (res.data?.error) throw new Error(res.data.error);
      setDone('Report sent. GIG support reviews it and the review stays visible until a decision is recorded.');
      setDetails('');
      onDone?.();
    } catch (e) {
      setError(e.response?.data?.error || e.message || 'Could not send the report');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setError(''); setDone(''); } }}>
      <DialogTrigger asChild>
        {trigger || (
          <button className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-brand-ink/40 hover:text-red-600">
            <Flag className="h-3 w-3" /> Report
          </button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle className="font-display text-lg font-extrabold">Report this review</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <p className="rounded-lg bg-brand-mist/70 px-3 py-2 text-[11.5px] leading-relaxed text-brand-ink/60">
            “{review.comment || 'No written feedback'}”
          </p>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-ink/45">Why are you reporting it</p>
            <select value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-black/10 bg-white px-3 text-[12.5px] outline-none focus:border-brand-orange">
              {REASONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          <Textarea rows={3} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="What is wrong with this review?" className="text-[12.5px]" />
          {error && <p className="text-[12px] text-red-600">{error}</p>}
          {done && <p className="text-[12px] text-emerald-700">{done}</p>}
          <Button onClick={submit} disabled={saving} className="w-full rounded-full bg-brand-black text-white">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Send report'}
          </Button>
          <p className="text-[10.5px] leading-relaxed text-brand-ink/40">Reviews are never edited by the people they describe. Only GIG can hide a review, and every decision is recorded.</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}