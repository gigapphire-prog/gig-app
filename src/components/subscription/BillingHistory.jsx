import { useEffect, useState } from 'react';
import { Loader2, Receipt } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import StatusBadge from '@/components/gig/StatusBadge';
import { money, formatDate } from '@/lib/gig';

export default function BillingHistory({ userId }) {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    base44.entities.Payment.filter(
      { customer_id: userId, purchase_type: 'subscription' },
      { sort: '-created_date', limit: 25 },
    )
      .then((page) => { if (active) setPayments(page.items || []); })
      .catch(() => {})
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [userId]);

  return (
    <section className="mt-5 rounded-2xl border border-black/10 bg-white p-5">
      <p className="flex items-center gap-2 font-display text-[15px] font-extrabold">
        <Receipt className="h-4 w-4 text-brand-orange" /> Billing history
      </p>
      {loading ? (
        <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-brand-orange" /></div>
      ) : payments.length === 0 ? (
        <p className="mt-3 text-[12.5px] text-brand-ink/50">No membership charges yet. Your trial does not create a charge.</p>
      ) : (
        <div className="mt-3 divide-y divide-black/5">
          {payments.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div>
                <p className="text-[12.5px] font-semibold">{p.description || p.job_title || 'Membership'}</p>
                <p className="text-[11px] text-brand-ink/45">
                  {formatDate(p.paid_at || p.created_date, true)}
                  {p.payment_reference ? ` · ${p.payment_reference}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[12.5px] font-semibold">{money(p.amount)}</span>
                <StatusBadge status={p.status} />
              </div>
            </div>
          ))}
        </div>
      )}
      <p className="mt-3 text-[10.5px] leading-relaxed text-brand-ink/40">
        Card details are handled by the payment provider. GIG never stores card numbers.
      </p>
    </section>
  );
}