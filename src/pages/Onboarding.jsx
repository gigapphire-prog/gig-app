import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Loader2, Briefcase, HardHat } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';

export default function Onboarding() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ account_type: 'customer', phone: '', city: 'Phoenix', zip: '', full_name: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    const draft = (() => { try { return JSON.parse(sessionStorage.getItem('gig_signup') || 'null'); } catch (e) { return null; } })();
    const next = {
      account_type: user.account_type || draft?.account_type || 'customer',
      phone: user.phone || draft?.phone || '',
      city: user.city || draft?.city || 'Phoenix',
      zip: user.zip || draft?.zip || '',
      full_name: user.full_name || draft?.full_name || '',
    };
    setForm(next);
    if (user.onboarding_complete && user.account_type) {
      navigate(user.role === 'admin' ? '/admin' : user.account_type === 'worker' ? '/worker' : '/dashboard', { replace: true });
      return;
    }
    setLoading(false);
  }, [user, navigate]);

  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const updated = await base44.auth.updateMe({
        account_type: form.account_type,
        phone: form.phone,
        city: form.city,
        zip: form.zip,
        full_name: form.full_name || user.full_name,
        onboarding_complete: true,
      });
      const name = form.full_name || updated.full_name || user.full_name || 'GIG member';
      if (form.account_type === 'worker') {
        const existing = await base44.entities.WorkerProfile.filter({ user_id: user.id });
        if (!(existing.items || []).length) {
          await base44.entities.WorkerProfile.create({
            user_id: user.id,
            full_name: name,
            email: user.email,
            phone: form.phone,
            city: form.city,
            zip: form.zip,
            trades: [],
            skills: [],
            verification_status: 'not_submitted',
            account_status: 'active',
          });
        }
      } else {
        const existing = await base44.entities.CustomerProfile.filter({ user_id: user.id });
        if (!(existing.items || []).length) {
          await base44.entities.CustomerProfile.create({
            user_id: user.id,
            full_name: name,
            email: user.email,
            phone: form.phone,
            city: form.city,
            zip: form.zip,
            account_status: 'active',
          });
        }
      }
      // Every new account gets one 3-day free trial, recorded server-side.
      await base44.functions
        .invoke('subscriptionOps', { action: 'ensure_trial', owner_type: form.account_type })
        .catch(() => {});
      sessionStorage.removeItem('gig_signup');
      navigate(form.account_type === 'worker' ? '/worker' : '/dashboard', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Could not save your profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="flex min-h-[60vh] items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-brand-orange" /></div>;
  }

  return (
    <div className="mx-auto max-w-xl">
      <p className="eyebrow text-brand-orange">Finish setting up</p>
      <h1 className="mt-3 font-display text-[28px] font-extrabold leading-tight">Welcome to GIG{form.full_name ? `, ${form.full_name.split(' ')[0]}` : ''}.</h1>
      <p className="mt-2 text-[13px] leading-relaxed text-brand-ink/55">
        Confirm how you'll use GIG and add the details we use for booking and notifications.
      </p>

      <form onSubmit={submit} className="mt-6 rounded-2xl border border-black/10 bg-white p-6">
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            ['customer', 'Customer', 'Post jobs and book professionals', Briefcase],
            ['worker', 'Worker', 'Find work and get paid', HardHat],
          ].map(([value, label, copy, Icon]) => (
            <button
              key={value}
              type="button"
              onClick={() => update('account_type', value)}
              className={`flex items-start gap-3 rounded-xl border p-4 text-left transition ${form.account_type === value ? 'border-brand-orange bg-orange-50/50' : 'border-black/10 hover:border-black/25'}`}
            >
              <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${form.account_type === value ? 'bg-brand-orange text-white' : 'bg-brand-mist text-brand-ink/50'}`}>
                <Icon className="h-4 w-4" />
              </span>
              <span>
                <span className="block text-[13px] font-semibold">{label}</span>
                <span className="mt-0.5 block text-[11px] leading-snug text-brand-ink/55">{copy}</span>
              </span>
            </button>
          ))}
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="text-[12px] font-medium text-brand-ink/60">Full name</label>
            <input required value={form.full_name} onChange={(e) => update('full_name', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
          </div>
          <div>
            <label className="text-[12px] font-medium text-brand-ink/60">Phone</label>
            <input required value={form.phone} onChange={(e) => update('phone', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
          </div>
          <div>
            <label className="text-[12px] font-medium text-brand-ink/60">ZIP code</label>
            <input required value={form.zip} onChange={(e) => update('zip', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
          </div>
          <div className="sm:col-span-2">
            <label className="text-[12px] font-medium text-brand-ink/60">City</label>
            <input required value={form.city} onChange={(e) => update('city', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
          </div>
        </div>

        {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}

        <button type="submit" disabled={saving} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-orange px-6 py-3 text-[13px] font-semibold text-white disabled:opacity-60">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Continue to dashboard <ArrowRight className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}