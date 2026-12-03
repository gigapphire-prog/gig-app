import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PageHead from '@/components/gig/PageHead';
import StatusBadge from '@/components/gig/StatusBadge';
import EmptyState from '@/components/gig/EmptyState';
import DisputeDetail from '@/components/admin/DisputeDetail';
import { formatDate } from '@/lib/gig';

const arr = (x) => (Array.isArray(x) ? x : (x?.items || []));

export default function AdminDisputes() {
  const [disputes, setDisputes] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [filter, setFilter] = useState('open');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const rows = await base44.entities.Dispute.list('-created_date', 200);
    const list = arr(rows);
    setDisputes(list);
    setSelectedId((current) => current || list[0]?.id || '');
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const visible = disputes.filter((d) => {
    if (filter === 'open') return ['open', 'investigating'].includes(d.status);
    if (filter === 'resolved') return ['resolved_customer', 'resolved_worker', 'closed'].includes(d.status);
    return true;
  });
  const selected = disputes.find((d) => d.id === selectedId) || visible[0] || null;

  return (
    <div>
      <PageHead eyebrow="Dispute resolution" title="Disputes" subtitle="Review evidence, talk to both parties, approve eligible refunds and record an audited decision." />

      <div className="mb-4 flex flex-wrap gap-2">
        {[['open', 'Open'], ['resolved', 'Resolved'], ['all', 'All']].map(([key, label]) => (
          <button key={key} onClick={() => setFilter(key)} className={`rounded-full px-3.5 py-2 text-[11.5px] font-semibold ${filter === key ? 'bg-brand-black text-white' : 'border border-black/10 bg-white text-brand-ink/60'}`}>{label}</button>
        ))}
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-xl bg-white" />
      ) : disputes.length === 0 ? (
        <EmptyState icon={AlertTriangle} title="No disputes yet" description="Disputes opened by customers or workers appear here for administrator review." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="space-y-2">
            {visible.length === 0 && <p className="text-[12px] text-brand-ink/45">No disputes in this view.</p>}
            {visible.map((d) => (
              <button
                key={d.id}
                onClick={() => setSelectedId(d.id)}
                className={`w-full rounded-xl border p-3 text-left transition ${selected?.id === d.id ? 'border-brand-orange bg-brand-orange/5' : 'border-black/10 bg-white hover:border-black/20'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-[12.5px] font-semibold">{d.job_title || 'Disputed job'}</p>
                  <StatusBadge status={d.status} />
                </div>
                <p className="mt-0.5 text-[10.5px] capitalize text-brand-ink/45">{String(d.complaint_type || 'other').replace(/_/g, ' ')} · {d.raised_by_role}</p>
                <p className="mt-1 line-clamp-1 text-[11px] text-brand-ink/55">{d.reason}</p>
                <p className="mt-0.5 text-[10px] text-brand-ink/35">{formatDate(d.created_date)}</p>
              </button>
            ))}
          </div>

          <div>
            {selected ? <DisputeDetail dispute={selected} onChanged={load} /> : <p className="text-[12px] text-brand-ink/45">Select a dispute to review it.</p>}
          </div>
        </div>
      )}
    </div>
  );
}