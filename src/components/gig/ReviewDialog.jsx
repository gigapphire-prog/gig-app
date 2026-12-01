import { useState } from 'react';
import { Star } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';

export default function ReviewDialog({ job, revieweeName, onDone, trigger }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setSaving(true);
    setError('');
    try {
      const res = await base44.functions.invoke('jobWorkflow', { action: 'review', job_id: job.id, rating, comment });
      if (res.data?.error) throw new Error(res.data.error);
      setOpen(false);
      setComment('');
      onDone?.();
    } catch (e) {
      setError(e.response?.data?.error || e.message || 'Could not submit review');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || <Button variant="outline" className="rounded-full text-[12px]">Leave a review</Button>}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle className="font-display text-lg font-extrabold">Review {revieweeName}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <p className="text-[12px] font-medium text-brand-ink/60">Rating</p>
            <div className="mt-1 flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" onClick={() => setRating(n)} aria-label={`${n} star`}>
                  <Star className="h-6 w-6" fill={rating >= n ? '#FF6B00' : 'none'} stroke={rating >= n ? '#FF6B00' : '#CFCFCF'} strokeWidth={1.7} />
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-[12px] font-medium text-brand-ink/60">Feedback</p>
            <Textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={4} placeholder="How did the job go?" className="mt-1 text-[13px]" />
          </div>
          {error && <p className="text-[12px] text-red-600">{error}</p>}
          <Button onClick={submit} disabled={saving} className="w-full rounded-full bg-brand-orange text-white hover:bg-brand-orange/90">
            {saving ? 'Submitting...' : 'Submit review'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}