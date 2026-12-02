import { useEffect, useMemo, useState } from 'react';
import { Search, FileCheck2, ShieldCheck } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PageHead from '@/components/gig/PageHead';
import StatCard from '@/components/gig/StatCard';
import { formatDate } from '@/lib/gig';

const TYPE_LABELS = {
  customer_terms: 'Customer terms',
  worker_terms: 'Worker terms',
  service_waiver: 'Service waiver',
  cancellation_policy: 'Cancellation policy',
  privacy_policy: 'Privacy policy',
};

export default function AdminAgreements() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [type, setType] = useState('all');

  useEffect(() => {
    const load = async () => {
      const res = await base44.entities.AgreementAcceptance.list('-accepted_at', 500).catch(() => ({ items: [] }));
      setRows(res.items || []);
      setLoading(false);
    };
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (type !== 'all' && r.agreement_type !== type) return false;
      if (!q) return true;
      return `${r.user_name} ${r.user_email} ${r.job_title} ${r.agreement_type}`.toLowerCase().includes(q);
    });
  }, [rows, query, type]);

  const counts = useMemo(() => {
    const map = {};
    rows.forEach((r) => { map[r.agreement_type] = (map[r.agreement_type] || 0) + 1; });
    return map;
  }, [rows]);

  return (
    <div>
      <PageHead
        eyebrow="Administration"
        title="Agreements & acceptances"
        subtitle="Every waiver, terms and cancellation-policy acceptance recorded against a user, with version, timestamp and the booking it covers."
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <StatCard label="Acceptances" value={rows.length} hint="All agreement records" icon={FileCheck2} />
        <StatCard label="Workers" value={counts.worker_terms || 0} hint="Worker terms accepted" icon={ShieldCheck} />
        <StatCard label="Customers" value={counts.customer_terms || 0} hint="Customer terms accepted" icon={FileCheck2} />
      </div>

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-brand-ink/35" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by user, email or job"
            className="h-10 w-full rounded-lg border border-black/10 bg-white pl-9 pr-3 text-[12.5px] outline-none focus:border-brand-orange"
          />
        </div>
        <select value={type} onChange={(e) => setType(e.target.value)} className="h-10 rounded-lg border border-black/10 bg-white px-3 text-[12.5px] outline-none focus:border-brand-orange">
          <option value="all">All agreement types</option>
          {Object.entries(TYPE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-black/10 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead className="border-b border-black/10 bg-brand-mist/50">
              <tr className="text-[10.5px] uppercase tracking-wider text-brand-ink/45">
                <th className="px-4 py-3 font-semibold">User</th>
                <th className="px-4 py-3 font-semibold">Agreement</th>
                <th className="px-4 py-3 font-semibold">Version</th>
                <th className="px-4 py-3 font-semibold">Booking</th>
                <th className="px-4 py-3 font-semibold">Accepted</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={5} className="px-4 py-10 text-center text-[12.5px] text-brand-ink/40">Loading agreements...</td></tr>}
              {!loading && filtered.map((r) => (
                <tr key={r.id} className="border-b border-black/5 last:border-0">
                  <td className="px-4 py-3">
                    <p className="text-[12.5px] font-semibold">{r.user_name || 'Member'}</p>
                    <p className="text-[11px] text-brand-ink/45">{r.user_email}</p>
                  </td>
                  <td className="px-4 py-3 text-[12px]">{TYPE_LABELS[r.agreement_type] || r.agreement_type}</td>
                  <td className="px-4 py-3 text-[12px] text-brand-ink/60">v{r.version || '1.0'}</td>
                  <td className="px-4 py-3 text-[12px] text-brand-ink/60">{r.job_title || '—'}</td>
                  <td className="px-4 py-3 text-[12px] text-brand-ink/60">{formatDate(r.accepted_at, true)}</td>
                </tr>
              ))}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-10 text-center text-[12.5px] text-brand-ink/40">No agreement acceptances recorded yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}