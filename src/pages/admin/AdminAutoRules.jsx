import { useEffect, useState } from 'react';
import { Plus, Loader2, RefreshCw, ExternalLink, Pencil } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PageHead from '@/components/gig/PageHead';
import AutoRuleEditor from '@/components/admin/AutoRuleEditor';
import { AUTO_SERVICES, REQUIREMENT_TYPE_LABEL, TONE_CLASS, serviceLabel } from '@/lib/automotive';

const STATUS_TONE = {
  verified: 'green',
  pending_legal_review: 'yellow',
  unverified: 'gray',
  rejected: 'red',
};

const STATUS_LABEL = {
  verified: 'Verified',
  pending_legal_review: 'Pending legal review',
  unverified: 'Unverified',
  rejected: 'Not required',
};

export default function AdminAutoRules() {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState({ state: '', service: '', status: '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    const rows = await base44.entities.AutoServiceRule.list('-created_date', 300);
    setRules(rows.items || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const saveRule = async (rule) => {
    setSaving(true);
    setError('');
    try {
      const res = await base44.functions.invoke('autoComplianceOps', { action: 'upsert_rule', rule });
      if (res.data?.error) { setError(res.data.error); return; }
      setEditing(null);
      setMessage(`Rule saved. ${res.data.affected_workers || 0} worker region(s) recalculated.`);
      await load();
    } catch (e) {
      setError(e.response?.data?.error || 'Could not save this rule.');
    } finally {
      setSaving(false);
    }
  };

  const recalcAll = async () => {
    setSaving(true);
    setError('');
    try {
      const res = await base44.functions.invoke('autoComplianceOps', { action: 'recalculate_all' });
      setMessage(`Recalculated compliance for ${res.data.workers_recalculated || 0} worker(s).`);
      await load();
    } catch (e) {
      setError('Could not recalculate worker compliance.');
    } finally {
      setSaving(false);
    }
  };

  const visible = rules.filter((r) =>
    (!filter.state || (filter.state === '__federal' ? !r.state_abbr : (r.state_abbr || '') === filter.state)) &&
    (!filter.service || r.service === filter.service) &&
    (!filter.status || r.verification_status === filter.status),
  );

  const select = 'h-10 rounded-lg border border-black/10 bg-white px-3 text-[12px] outline-none focus:border-brand-orange';

  return (
    <div className="mx-auto max-w-6xl">
      <PageHead
        eyebrow="Automotive licensing"
        title="Licensing rules"
        subtitle="Every automotive requirement is recorded per location and per service with its official source, effective date and verification state. Rules left unverified keep that service blocked."
        actions={
          <div className="flex items-center gap-2">
            <button type="button" onClick={recalcAll} disabled={saving} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-black/10 bg-white px-3 text-[12px] font-semibold text-brand-ink/70 disabled:opacity-40">
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />} Recalculate all
            </button>
            <button type="button" onClick={() => setEditing({})} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-black px-3.5 text-[12px] font-semibold text-white">
              <Plus className="h-3.5 w-3.5" /> New rule
            </button>
          </div>
        }
      />

      {message && <p className="mb-3 rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">{message}</p>}
      {error && <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <select value={filter.state} onChange={(e) => setFilter((f) => ({ ...f, state: e.target.value }))} className={select}>
          <option value="">All locations</option>
          <option value="__federal">Federal only</option>
          {[...new Set(rules.map((r) => r.state_abbr).filter(Boolean))].sort().map((abbr) => (
            <option key={abbr} value={abbr}>{abbr}</option>
          ))}
        </select>
        <select value={filter.service} onChange={(e) => setFilter((f) => ({ ...f, service: e.target.value }))} className={select}>
          <option value="">All services</option>
          <option value="all">All services (rule)</option>
          {AUTO_SERVICES.map((s) => <option key={s.slug} value={s.slug}>{s.label}</option>)}
        </select>
        <select value={filter.status} onChange={(e) => setFilter((f) => ({ ...f, status: e.target.value }))} className={select}>
          <option value="">Any status</option>
          {Object.entries(STATUS_LABEL).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <p className="ml-auto text-[11.5px] text-brand-ink/45">{visible.length} of {rules.length} rules</p>
      </div>

      {loading ? (
        <div className="flex h-40 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-brand-orange" /></div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-black/10 bg-white">
          <table className="w-full text-left text-[12px]">
            <thead className="bg-brand-mist/70 text-[10.5px] uppercase tracking-wide text-brand-ink/50">
              <tr>
                <th className="px-3 py-2.5">Location</th>
                <th className="px-3 py-2.5">Service</th>
                <th className="px-3 py-2.5">Requirement</th>
                <th className="px-3 py-2.5">Verified</th>
                <th className="px-3 py-2.5">Source</th>
                <th className="px-3 py-2.5"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {visible.map((rule) => {
                const tone = STATUS_TONE[rule.verification_status] || 'gray';
                return (
                  <tr key={rule.id}>
                    <td className="px-3 py-2.5">
                      <p className="font-semibold">{rule.state_abbr || 'Federal'}</p>
                      <p className="text-[11px] text-brand-ink/45">{[rule.city, rule.county].filter(Boolean).join(' · ') || 'Statewide'}</p>
                    </td>
                    <td className="px-3 py-2.5">{rule.service === 'all' ? 'All services' : serviceLabel(rule.service)}</td>
                    <td className="px-3 py-2.5">
                      <p className="font-semibold">{rule.credential_name}</p>
                      <p className="text-[11px] text-brand-ink/45">{REQUIREMENT_TYPE_LABEL[rule.requirement_type] || rule.requirement_type}</p>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${TONE_CLASS[tone]}`}>{STATUS_LABEL[rule.verification_status] || rule.verification_status}</span>
                      <p className="mt-1 text-[10.5px] text-brand-ink/45">{rule.last_verified_date || 'No verification date'}</p>
                    </td>
                    <td className="px-3 py-2.5">
                      {rule.official_source ? (
                        <a href={rule.official_source} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-orange">Source <ExternalLink className="h-3 w-3" /></a>
                      ) : <span className="text-[11px] text-brand-ink/40">None</span>}
                      {rule.pending_changes && <p className="mt-1 text-[10.5px] text-amber-700">Pending change</p>}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <button type="button" onClick={() => setEditing(rule)} className="inline-flex h-8 items-center gap-1 rounded-lg border border-black/10 px-2.5 text-[11px] font-semibold text-brand-ink/70"><Pencil className="h-3 w-3" /> Edit</button>
                    </td>
                  </tr>
                );
              })}
              {visible.length === 0 && (
                <tr><td colSpan={6} className="px-3 py-10 text-center text-[12px] text-brand-ink/45">No rules match this filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <AutoRuleEditor rule={editing} saving={saving} onSave={saveRule} onClose={() => setEditing(null)} />
      )}
    </div>
  );
}