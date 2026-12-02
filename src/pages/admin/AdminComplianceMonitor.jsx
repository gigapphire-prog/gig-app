import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, ShieldAlert, FileWarning, CalendarClock, ArrowUpRight } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PageHead from '@/components/gig/PageHead';
import StatCard from '@/components/gig/StatCard';
import MissingRequirementsCard from '@/components/admin/MissingRequirementsCard';
import ExpiringCredentialsCard from '@/components/admin/ExpiringCredentialsCard';
import PendingRuleApprovals from '@/components/admin/PendingRuleApprovals';
import RegulatoryWatchCard from '@/components/admin/RegulatoryWatchCard';
import ServiceControlsCard from '@/components/admin/ServiceControlsCard';
import { missingRequirements, daysUntil } from '@/lib/states';

const arr = (x) => (Array.isArray(x) ? x : (x?.items || []));
const VERIFIED = ['verified', 'approved'];

export default function AdminComplianceMonitor() {
  const [states, setStates] = useState([]);
  const [rules, setRules] = useState([]);
  const [credentials, setCredentials] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    const [s, r, c, p] = await Promise.all([
      base44.entities.StateCompliance.list('-created_date', 200).catch(() => []),
      base44.entities.StateTradeRule.list('-created_date', 500).catch(() => []),
      base44.entities.WorkerCredential.list('-created_date', 500).catch(() => []),
      base44.entities.WorkerProfile.list('-created_date', 500).catch(() => []),
    ]);
    setStates(arr(s));
    setRules(arr(r));
    setCredentials(arr(c));
    setProfiles(arr(p));
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const run = async (key, payload, okMessage) => {
    setBusyKey(key); setMessage(''); setError('');
    try {
      const res = await base44.functions.invoke('complianceOps', payload);
      if (res.data?.error) throw new Error(res.data.error);
      setMessage(okMessage);
      await load();
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'That compliance change could not be saved.');
    } finally {
      setBusyKey('');
    }
  };

  if (loading) return <div className="h-64 animate-pulse rounded-xl bg-white" />;

  const approvedStates = states.filter((s) => (s.operational_status || '') === 'approved');
  const awaitingStates = states.filter((s) => ['pending_legal_review', 'pending_approval'].includes(s.operational_status));
  const missingRows = states
    .map((s) => ({ abbr: s.state_abbr, name: s.state_name, missing: missingRequirements(s) }))
    .filter((r) => r.missing.length)
    .sort((a, b) => b.missing.length - a.missing.length);
  const pendingRules = rules
    .filter((r) => r.approval_status !== 'approved' || !VERIFIED.includes(r.verification_status))
    .slice(0, 20);
  const approvedRules = rules.filter((r) => r.approval_status === 'approved').slice(0, 12);

  const nameByUser = profiles.reduce((acc, p) => {
    if (p.user_id) acc[p.user_id] = p.full_name || p.email || '';
    return acc;
  }, {});
  const expiring = credentials
    .filter((c) => c.expiration_date)
    .map((c) => ({ ...c, days: daysUntil(c.expiration_date), worker_name: nameByUser[c.worker_id] || c.worker_email || 'Worker' }))
    .filter((c) => c.days !== null && c.days <= 90)
    .sort((a, b) => a.days - b.days)
    .slice(0, 30);

  const reviewItems = [
    ...states.filter((s) => s.next_review_date).map((s) => ({ key: `s-${s.id}`, label: `${s.state_name} review`, date: s.next_review_date, days: daysUntil(s.next_review_date) })),
    ...rules.filter((r) => r.next_review_date).map((r) => ({ key: `r-${r.id}`, label: `${r.trade} · ${r.state_abbr}`, date: r.next_review_date, days: daysUntil(r.next_review_date) })),
  ];
  const overdue = reviewItems.filter((i) => i.days !== null && i.days < 0).sort((a, b) => a.days - b.days).slice(0, 12);

  const effectiveItems = [
    ...states.filter((s) => s.effective_date).map((s) => ({ key: `se-${s.id}`, label: `${s.state_name} rules`, date: s.effective_date, days: daysUntil(s.effective_date) })),
    ...rules.filter((r) => r.effective_date).map((r) => ({ key: `re-${r.id}`, label: `${r.trade} · ${r.state_abbr}`, date: r.effective_date, days: daysUntil(r.effective_date) })),
  ];
  const upcoming = effectiveItems.filter((i) => i.days !== null && i.days >= 0).sort((a, b) => a.days - b.days).slice(0, 12);

  return (
    <div>
      <PageHead
        eyebrow="Nationwide compliance"
        title="Compliance monitoring"
        subtitle="What is missing, what is expiring and what is waiting on legal sign-off. GIG never approves a requirement that has not been verified."
        actions={
          <Link to="/admin/states" className="inline-flex items-center gap-1.5 rounded-full bg-brand-orange px-4 py-2.5 text-[12.5px] font-semibold text-white">
            <MapPin className="h-3.5 w-3.5" /> State profiles <ArrowUpRight className="h-3 w-3" />
          </Link>
        }
      />

      {(message || error) && (
        <div className="mb-4 space-y-2">
          {message && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">{message}</p>}
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Open states" value={`${approvedStates.length}/${states.length}`} hint="Approved for bookings" icon={MapPin} accent />
        <StatCard label="Awaiting legal review" value={awaitingStates.length} hint="States not yet approved" icon={ShieldAlert} />
        <StatCard label="Missing requirements" value={missingRows.length} hint="States with blank fields" icon={FileWarning} />
        <StatCard label="Credentials expiring" value={expiring.length} hint="Within 90 days or expired" icon={CalendarClock} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <MissingRequirementsCard rows={missingRows} />
        <ExpiringCredentialsCard items={expiring} />
        <PendingRuleApprovals
          rows={pendingRules}
          busyKey={busyKey}
          onVerify={(rule) => run(
            `${rule.state_abbr}-${rule.trade}`,
            { action: 'upsert_trade_rule', state_abbr: rule.state_abbr, trade: rule.trade, patch: { verification_status: 'verified' } },
            `${rule.trade} requirements for ${rule.state_abbr} marked verified.`
          )}
          onApprove={(rule) => run(
            `${rule.state_abbr}-${rule.trade}`,
            { action: 'upsert_trade_rule', state_abbr: rule.state_abbr, trade: rule.trade, patch: { approval_status: 'approved' } },
            `${rule.trade} approved for bookings in ${rule.state_abbr}.`
          )}
        />
        <RegulatoryWatchCard overdue={overdue} upcoming={upcoming} />
        <div className="lg:col-span-2">
          <ServiceControlsCard
            states={approvedStates}
            rules={approvedRules}
            busyKey={busyKey}
            onPauseState={(s) => run(
              `state-${s.state_abbr}`,
              { action: 'set_status', state_abbr: s.state_abbr, status: 'restricted', status_reason: 'Temporarily paused from the compliance monitor.' },
              `${s.state_name} paused. New bookings are blocked there.`
            )}
            onDisableRule={(r) => run(
              `rule-${r.id}`,
              { action: 'set_trade_status', state_abbr: r.state_abbr, trade: r.trade, status: 'disabled' },
              `${r.trade} disabled in ${r.state_abbr}.`
            )}
          />
        </div>
      </div>

      <p className="mt-4 rounded-lg bg-brand-mist px-3 py-2 text-[10.5px] leading-relaxed text-brand-ink/50">
        This system supports legal compliance. It does not replace review by a qualified attorney — flag uncertain requirements for counsel before launch.
      </p>
    </div>
  );
}