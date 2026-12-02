import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { money } from '@/lib/gig';

// GIG revenue by month and state, with refunds and retained fees subtracted from context.
export default function RevenueSummaryPanel() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    base44.functions.invoke('paymentOps', { action: 'revenue_summary' })
      .then((res) => {
        if (res.data?.error) setError(res.data.error);
        else setData(res.data);
      })
      .catch((e) => setError(e.response?.data?.error || e.message));
  }, []);

  if (error) return <p className="p-4 text-[12px] text-red-700">{error}</p>;
  if (!data) return <div className="m-4 h-32 animate-pulse rounded-lg bg-brand-mist" />;

  const rows = [
    ['Gross collected', data.gross],
    ['Customer deposits', data.deposits],
    ['Commission revenue', data.commission],
    ['Refunded', data.refunded],
    ['Cancellation fees retained', data.fees_retained],
  ];

  return (
    <div className="p-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map(([label, value]) => (
          <div key={label} className="rounded-lg border border-black/10 p-3">
            <p className="text-[10.5px] uppercase tracking-wider text-brand-ink/40">{label}</p>
            <p className="mt-1 font-display text-[18px] font-extrabold">{money(value || 0)}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-[12px] font-semibold">By month</p>
          <div className="mt-2 space-y-1.5">
            {(data.by_month || []).length === 0 && <p className="text-[11.5px] text-brand-ink/45">No settled payments yet.</p>}
            {(data.by_month || []).map((row) => (
              <div key={row.month} className="flex items-center justify-between rounded-lg bg-brand-mist/60 px-3 py-2 text-[11.5px]">
                <span>{row.month}</span>
                <span className="font-semibold">{money(row.amount)}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <p className="text-[12px] font-semibold">By state</p>
          <div className="mt-2 space-y-1.5">
            {(data.by_state || []).length === 0 && <p className="text-[11.5px] text-brand-ink/45">No settled payments yet.</p>}
            {(data.by_state || []).map((row) => (
              <div key={row.state} className="flex items-center justify-between rounded-lg bg-brand-mist/60 px-3 py-2 text-[11.5px]">
                <span>{row.state}</span>
                <span className="font-semibold">{money(row.amount)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}