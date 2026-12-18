import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, LogOut, ShieldCheck, KeyRound } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import PageHead from '@/components/gig/PageHead';
import StatusBadge from '@/components/gig/StatusBadge';
import GoogleCalendarCard from '@/components/calendar/GoogleCalendarCard';
import { CITY_SUGGESTIONS } from '@/lib/gig';

export default function AccountSettings() {
  const { user, logout } = useAuth();
  const [form, setForm] = useState({ full_name: '', phone: '', city: '', zip: '' });
  const [worker, setWorker] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [pw, setPw] = useState({ current: '', next: '' });
  const [pwMessage, setPwMessage] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwSaving, setPwSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const profiles = user.account_type === 'worker'
        ? await base44.entities.WorkerProfile.filter({ user_id: user.id })
        : await base44.entities.CustomerProfile.filter({ user_id: user.id });
      const profile = (profiles.items || [])[0];
      if (user.account_type === 'worker') setWorker(profile || null);
      setForm({
        full_name: user.full_name || profile?.full_name || '',
        phone: user.phone || profile?.phone || '',
        city: user.city || profile?.city || '',
        zip: user.zip || profile?.zip || '',
      });
      setLoading(false);
    };
    load();
  }, [user]);

  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      await base44.auth.updateMe({ full_name: form.full_name, phone: form.phone, city: form.city, zip: form.zip });
      const entity = user.account_type === 'worker' ? base44.entities.WorkerProfile : base44.entities.CustomerProfile;
      const profiles = await entity.filter({ user_id: user.id });
      const profile = (profiles.items || [])[0];
      if (profile) {
        await entity.update(profile.id, { full_name: form.full_name, phone: form.phone, city: form.city, zip: form.zip });
      }
      setMessage('Account details saved.');
    } catch (err) {
      setError(err.message || 'Could not save your details');
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setPwSaving(true);
    setPwError('');
    setPwMessage('');
    try {
      await base44.auth.changePassword({ userId: user.id, currentPassword: pw.current, newPassword: pw.next });
      setPw({ current: '', next: '' });
      setPwMessage('Password updated.');
    } catch (err) {
      setPwError(err.response?.data?.message || err.message || 'Could not update password');
    } finally {
      setPwSaving(false);
    }
  };

  if (loading) return <div className="h-64 animate-pulse rounded-xl bg-white" />;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHead eyebrow="Account" title="Account settings" subtitle="Manage your contact details, password and account type." />

      <div className="space-y-5">
        <section className="rounded-xl border border-black/10 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[10.5px] uppercase tracking-wider text-brand-ink/40">Account type</p>
              <p className="mt-1 text-[14px] font-semibold capitalize">{user.role === 'admin' ? 'Administrator' : user.account_type || 'Customer'}</p>
            </div>
            <div className="text-right">
              <p className="text-[10.5px] uppercase tracking-wider text-brand-ink/40">Email</p>
              <p className="mt-1 text-[12.5px] font-medium">{user.email}</p>
            </div>
            {worker && (
              <div className="text-right">
                <p className="text-[10.5px] uppercase tracking-wider text-brand-ink/40">Worker verification</p>
                <div className="mt-1"><StatusBadge status={worker.verification_status} /></div>
              </div>
            )}
          </div>
          {worker && (
            <div className="mt-4 flex flex-wrap gap-2 border-t border-black/5 pt-4">
              <Link to="/verification" className="inline-flex items-center gap-1.5 rounded-full border border-black/10 px-4 py-2 text-[12px] font-semibold"><ShieldCheck className="h-3.5 w-3.5" /> Verification center</Link>
              <Link to="/worker-profile" className="rounded-full border border-black/10 px-4 py-2 text-[12px] font-semibold">Edit worker profile</Link>
            </div>
          )}
        </section>

        <form onSubmit={save} className="rounded-xl border border-black/10 bg-white p-5">
          <p className="font-display text-[15px] font-extrabold">Contact details</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="text-[12px] font-medium text-brand-ink/60">Full name</label>
              <input required value={form.full_name} onChange={(e) => update('full_name', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
            </div>
            <div>
              <label className="text-[12px] font-medium text-brand-ink/60">Phone</label>
              <input value={form.phone} onChange={(e) => update('phone', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
            </div>
            <div>
              <label className="text-[12px] font-medium text-brand-ink/60">City</label>
              <input value={form.city} onChange={(e) => update('city', e.target.value)} list="account-city-suggestions" placeholder="City" className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
              <datalist id="account-city-suggestions">
                {CITY_SUGGESTIONS.map((c) => <option key={c} value={c} />)}
              </datalist>
            </div>
            <div>
              <label className="text-[12px] font-medium text-brand-ink/60">ZIP code</label>
              <input value={form.zip} onChange={(e) => update('zip', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
            </div>
          </div>
          {message && <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">{message}</p>}
          {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}
          <button type="submit" disabled={saving} className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-orange px-5 py-2.5 text-[12.5px] font-semibold text-white disabled:opacity-60">
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Save changes
          </button>
        </form>

        <form onSubmit={changePassword} className="rounded-xl border border-black/10 bg-white p-5">
          <p className="flex items-center gap-2 font-display text-[15px] font-extrabold"><KeyRound className="h-4 w-4 text-brand-orange" /> Password</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-[12px] font-medium text-brand-ink/60">Current password</label>
              <input required type="password" value={pw.current} onChange={(e) => setPw((p) => ({ ...p, current: e.target.value }))} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
            </div>
            <div>
              <label className="text-[12px] font-medium text-brand-ink/60">New password</label>
              <input required type="password" minLength={8} value={pw.next} onChange={(e) => setPw((p) => ({ ...p, next: e.target.value }))} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
            </div>
          </div>
          {pwMessage && <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">{pwMessage}</p>}
          {pwError && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{pwError}</p>}
          <button type="submit" disabled={pwSaving} className="mt-4 rounded-full border border-black/10 px-5 py-2.5 text-[12.5px] font-semibold disabled:opacity-60">
            {pwSaving ? 'Updating...' : 'Update password'}
          </button>
        </form>

        <GoogleCalendarCard />

        <section className="rounded-xl border border-black/10 bg-white p-5">
          <p className="font-display text-[15px] font-extrabold">Session</p>
          <button onClick={() => logout(true)} className="mt-3 inline-flex items-center gap-2 rounded-full border border-black/10 px-4 py-2.5 text-[12.5px] font-semibold text-brand-ink/70">
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </section>
      </div>
    </div>
  );
}