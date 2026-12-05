import { useEffect, useState } from 'react';
import { Loader2, Save, Megaphone, ScrollText, Inbox, Crown, Settings2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import PageHead from '@/components/gig/PageHead';
import StatusBadge from '@/components/gig/StatusBadge';
import DepositPolicyFields from '@/components/admin/DepositPolicyFields';
import { money, formatDate } from '@/lib/gig';

const arr = (x) => (Array.isArray(x) ? x : (x?.items || []));

export default function AdminSettings() {
  const [settings, setSettings] = useState(null);
  const [audit, setAudit] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [subs, setSubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sweepBusy, setSweepBusy] = useState(false);
  const [sweepNote, setSweepNote] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      const [s, a, c, sub] = await Promise.all([
        base44.entities.PlatformSettings.list('-created_date', 1).catch(() => []),
        base44.entities.AdminAuditLog.list('-created_date', 100).catch(() => []),
        base44.entities.ContactMessage.list('-created_date', 100).catch(() => []),
        base44.entities.Subscription.list('-created_date', 200).catch(() => []),
      ]);
      setSettings(arr(s)[0] || null);
      setAudit(arr(a));
      setContacts(arr(c));
      setSubs(arr(sub));
      setLoading(false);
    };
    load();
  }, []);

  const update = (key, value) => setSettings((s) => ({ ...s, [key]: value }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const payload = {
        commission_rate: Number(settings.commission_rate ?? 20),
        general_labor_commission_rate: Number(settings.general_labor_commission_rate ?? 10),
        licensed_commission_rate: Number(settings.licensed_commission_rate ?? 0),
        worker_license_price: Number(settings.worker_license_price ?? 20),
        subscription_price: Number(settings.subscription_price),
        subscriptions_enabled: Boolean(settings.subscriptions_enabled),
        subscription_required: Boolean(settings.subscription_required),
        promo_access_enabled: Boolean(settings.promo_access_enabled),
        same_day_enabled: Boolean(settings.same_day_enabled),
        booking_lead_hours: Number(settings.booking_lead_hours),
        cancellation_window_hours: Number(settings.cancellation_window_hours),
        cancellation_fee_percent: Number(settings.cancellation_fee_percent || 20),
        trial_days: Number(settings.trial_days || 3),
        announcement: settings.announcement || '',
        support_email: settings.support_email || '',
        launch_state: settings.launch_state || 'Nationwide',
      };
      const res = await base44.functions.invoke('adminOps', { action: 'save_settings', settings: payload });
      if (res.data?.error) throw new Error(res.data.error);
      setSettings(res.data.settings);
      setMessage('Platform settings saved and written to the audit log.');
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Could not save settings');
    } finally {
      setSaving(false);
    }
  };

  const runSweep = async () => {
    setSweepBusy(true);
    setSweepNote('');
    try {
      const res = await base44.functions.invoke('checkUpcomingEvents', {});
      if (res.data?.error) throw new Error(res.data.error);
      setSweepNote(`Sweep complete: ${res.data.trialsExpired || 0} trial(s) expired, ${res.data.subscriptionsLapsed || 0} subscription(s) lapsed, ${res.data.remindersSent || 0} reminder(s) sent.`);
      const sub = await base44.entities.Subscription.list('-created_date', 200).catch(() => []);
      setSubs(arr(sub));
    } catch (err) {
      setSweepNote(err.response?.data?.error || err.message || 'The maintenance sweep failed.');
    } finally {
      setSweepBusy(false);
    }
  };

  const markContact = async (contact, status) => {
    await base44.entities.ContactMessage.update(contact.id, { status });
    setContacts((prev) => prev.map((c) => (c.id === contact.id ? { ...c, status } : c)));
  };

  if (loading || !settings) return <div className="h-64 animate-pulse rounded-xl bg-white" />;

  const example = 300;
  const commission = Math.round(example * (Number(settings.general_labor_commission_rate ?? 10) / 100) * 100) / 100;

  return (
    <div>
      <PageHead eyebrow="Platform settings" title="Marketplace configuration" subtitle="Commission, subscriptions, booking policies, announcements and administrative audit history." />

      {(message || error) && (
        <div className="mb-4 space-y-2">
          {message && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">{message}</p>}
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}
        </div>
      )}

      <form onSubmit={save} className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-5">
          <section className="rounded-xl border border-black/10 bg-white p-5">
            <p className="flex items-center gap-2 font-display text-[15px] font-extrabold"><Settings2 className="h-4 w-4 text-brand-orange" /> Commission & pricing</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-[12px] font-medium text-brand-ink/60">General labor commission (%)</label>
                <input type="number" min="0" max="50" step="0.5" value={settings.general_labor_commission_rate ?? 10} onChange={(e) => update('general_labor_commission_rate', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
              </div>
              <div>
                <label className="text-[12px] font-medium text-brand-ink/60">Licensed service commission (%)</label>
                <input type="number" min="0" max="50" step="0.5" value={settings.licensed_commission_rate ?? 0} onChange={(e) => update('licensed_commission_rate', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
              </div>
              <div>
                <label className="text-[12px] font-medium text-brand-ink/60">Worker licensed price (USD / month)</label>
                <input type="number" min="0" step="1" value={settings.worker_license_price ?? 20} onChange={(e) => update('worker_license_price', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
              </div>
              <div>
                <label className="text-[12px] font-medium text-brand-ink/60">Customer licensed price (USD / month)</label>
                <input type="number" min="0" step="1" value={settings.subscription_price} onChange={(e) => update('subscription_price', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
              </div>
            </div>
            <div className="mt-3 rounded-lg bg-brand-mist/70 p-3 text-[11.5px]">
              <div className="flex justify-between"><span className="text-brand-ink/55">Example general labor job</span><span className="font-semibold">{money(example)}</span></div>
              <div className="flex justify-between"><span className="text-brand-ink/55">GIG commission ({settings.general_labor_commission_rate ?? 10}%)</span><span className="font-semibold text-brand-orange">{money(commission)}</span></div>
              <div className="flex justify-between border-t border-black/10 pt-1.5"><span className="text-brand-ink/55">Worker earnings</span><span className="font-semibold">{money(example - commission)}</span></div>
            </div>
            <p className="mt-2 text-[10.5px] text-brand-ink/40">General labor is free for workers and customers and carries the commission above. Licensed services need the role's membership and carry no extra commission. Changing a rate affects new bookings only.</p>
          </section>

          <section className="rounded-xl border border-black/10 bg-white p-5">
            <p className="flex items-center gap-2 font-display text-[15px] font-extrabold"><Crown className="h-4 w-4 text-brand-orange" /> Worker subscriptions</p>
            <div className="mt-3 space-y-2">
              {[
                ['subscriptions_enabled', 'Enable worker subscriptions'],
                ['subscription_required', 'Require an active subscription to accept work'],
                ['promo_access_enabled', 'Allow promotional subscription access'],
              ].map(([key, label]) => (
                <label key={key} className="flex items-center justify-between rounded-lg border border-black/10 px-3 py-2.5 text-[12px]">
                  <span>{label}</span>
                  <input type="checkbox" checked={Boolean(settings[key])} onChange={(e) => update(key, e.target.checked)} className="h-4 w-4 accent-[#FF6B00]" />
                </label>
              ))}
            </div>
            <p className="mt-2 text-[10.5px] text-brand-ink/40">Subscriptions are optional unless explicitly required. {subs.filter((s) => s.status === 'active').length} active subscription(s) on record.</p>
          </section>

          <DepositPolicyFields settings={settings} update={update} />

          <section className="rounded-xl border border-black/10 bg-white p-5">
            <p className="font-display text-[15px] font-extrabold">Licensing policy</p>
            <label className="mt-3 flex items-center justify-between rounded-lg border border-black/10 px-3 py-2.5 text-[12px]">
              <span>Require a license for every trade, in every state</span>
              <input type="checkbox" checked={Boolean(settings.require_license_all_trades)} onChange={(e) => update('require_license_all_trades', e.target.checked)} className="h-4 w-4 accent-[#FF6B00]" />
            </label>
            <p className="mt-2 text-[10.5px] text-brand-ink/40">When on, a worker cannot claim or book any trade without an approved license credential on file for that trade and state, even where the state rule does not list one.</p>
          </section>

          <section className="rounded-xl border border-black/10 bg-white p-5">
            <p className="font-display text-[15px] font-extrabold">Booking policies</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-[12px] font-medium text-brand-ink/60">Minimum booking lead time (hours)</label>
                <input type="number" min="0" value={settings.booking_lead_hours} onChange={(e) => update('booking_lead_hours', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
              </div>
              <div>
                <label className="text-[12px] font-medium text-brand-ink/60">Cancellation window (hours)</label>
                <input type="number" min="0" value={settings.cancellation_window_hours} onChange={(e) => update('cancellation_window_hours', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
              </div>
              <div>
                <label className="text-[12px] font-medium text-brand-ink/60">Late cancellation fee (%)</label>
                <input type="number" min="0" max="100" value={settings.cancellation_fee_percent ?? 20} onChange={(e) => update('cancellation_fee_percent', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
                <p className="mt-1 text-[10.5px] text-brand-ink/40">Only charged where the recorded state law permits a cancellation fee.</p>
              </div>
              <div>
                <label className="text-[12px] font-medium text-brand-ink/60">Free trial (days)</label>
                <input type="number" min="0" value={settings.trial_days ?? 3} onChange={(e) => update('trial_days', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
              </div>
              <div className="sm:col-span-2">
                <label className="flex items-center justify-between rounded-lg border border-black/10 px-3 py-2.5 text-[12px]">
                  <span>Allow same-day bookings</span>
                  <input type="checkbox" checked={Boolean(settings.same_day_enabled)} onChange={(e) => update('same_day_enabled', e.target.checked)} className="h-4 w-4 accent-[#FF6B00]" />
                </label>
              </div>
              <div>
                <label className="text-[12px] font-medium text-brand-ink/60">Support email (shown on contact page)</label>
                <input value={settings.support_email || ''} onChange={(e) => update('support_email', e.target.value)} placeholder="support@example.com" className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
              </div>
              <div>
                <label className="text-[12px] font-medium text-brand-ink/60">Primary market label (display only)</label>
                <input value={settings.launch_state || ''} onChange={(e) => update('launch_state', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
                <p className="mt-1 text-[10.5px] text-brand-ink/40">State activation is controlled in States &amp; Compliance, not here.</p>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-black/10 bg-white p-5">
            <p className="flex items-center gap-2 font-display text-[15px] font-extrabold"><Megaphone className="h-4 w-4 text-brand-orange" /> Platform announcement</p>
            <textarea rows={3} value={settings.announcement || ''} onChange={(e) => update('announcement', e.target.value)} placeholder="Shown on the customer dashboard and contact page." className="mt-2 w-full rounded-lg border border-black/10 p-3 text-[12.5px] outline-none focus:border-brand-orange" />
          </section>

          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-6 py-3 text-[13px] font-semibold text-white disabled:opacity-60">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save platform settings
          </button>
        </div>

        <div className="space-y-5">
          <section className="rounded-xl border border-black/10 bg-white p-5">
            <p className="flex items-center gap-2 font-display text-[15px] font-extrabold"><Inbox className="h-4 w-4 text-brand-orange" /> Contact inbox</p>
            <div className="mt-3 space-y-2">
              {contacts.length === 0 && <p className="text-[12px] text-brand-ink/45">No contact messages yet.</p>}
              {contacts.slice(0, 8).map((c) => (
                <div key={c.id} className="rounded-lg border border-black/10 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[12px] font-semibold">{c.name} · {c.topic}</p>
                    <StatusBadge status={c.status} />
                  </div>
                  <p className="mt-1 text-[11px] text-brand-ink/50">{c.email} {c.phone ? `· ${c.phone}` : ''}</p>
                  <p className="mt-1 line-clamp-3 text-[11.5px] text-brand-ink/60">{c.message}</p>
                  {c.status !== 'closed' && (
                    <button onClick={() => markContact(c, c.status === 'new' ? 'read' : 'closed')} className="mt-1.5 text-[10.5px] font-semibold text-brand-orange">
                      Mark {c.status === 'new' ? 'read' : 'closed'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-black/10 bg-white p-5">
            <p className="flex items-center gap-2 font-display text-[15px] font-extrabold"><ScrollText className="h-4 w-4 text-brand-orange" /> Audit log</p>
            <div className="mt-3 max-h-[420px] space-y-1.5 overflow-y-auto">
              {audit.length === 0 && <p className="text-[12px] text-brand-ink/45">No administrative actions recorded yet.</p>}
              {audit.map((a) => (
                <div key={a.id} className="rounded-lg bg-brand-mist/60 px-3 py-2">
                  <p className="text-[11.5px] font-semibold">{a.action.replace(/_/g, ' ')}</p>
                  <p className="text-[10.5px] text-brand-ink/45">{a.actor_email || 'system'} · {formatDate(a.created_date, true)}</p>
                  {a.details && <p className="mt-0.5 break-words text-[10.5px] text-brand-ink/50">{a.details}</p>}
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-black/10 bg-white p-5">
            <p className="font-display text-[15px] font-extrabold">Maintenance sweep</p>
            <p className="mt-1 text-[12px] leading-relaxed text-brand-ink/55">Expires finished free trials and lapsed billing periods, and sends 24-hour booking reminders to the customer and the worker.</p>
            <button onClick={runSweep} disabled={sweepBusy} className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-brand-black px-4 py-2.5 text-[12px] font-semibold text-white disabled:opacity-60">
              {sweepBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} Run maintenance sweep
            </button>
            {sweepNote && <p className="mt-2 rounded-lg bg-brand-mist/70 px-3 py-2 text-[11.5px] text-brand-ink/65">{sweepNote}</p>}
          </section>

          <section className="rounded-xl border border-black/10 bg-white p-5">
            <p className="font-display text-[15px] font-extrabold">Subscriptions on record</p>
            <div className="mt-2 space-y-1.5">
              {subs.length === 0 && <p className="text-[12px] text-brand-ink/45">No subscriptions yet.</p>}
              {subs.slice(0, 6).map((s) => (
                <div key={s.id} className="flex items-center justify-between rounded-lg border border-black/10 px-3 py-2 text-[11.5px]">
                  <span>{s.worker_email || 'Worker'}</span>
                  <span className="flex items-center gap-2"><span>{money(s.price)}/mo</span><StatusBadge status={s.status} /></span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </form>
    </div>
  );
}