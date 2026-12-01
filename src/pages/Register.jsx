import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check, Loader2, Briefcase, HardHat } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';

export default function Register() {
  const [params] = useSearchParams();
  const { user } = useAuth();
  const [form, setForm] = useState({
    full_name: '', email: '', phone: '', password: '', account_type: params.get('type') === 'worker' ? 'worker' : 'customer',
    city: 'Phoenix', zip: '', accepted: false,
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (user) setForm((f) => ({ ...f, full_name: f.full_name || user.full_name || '', email: f.email || user.email || '' }));
  }, [user]);

  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.accepted) { setError('Please accept the Terms of Service and Privacy Policy.'); return; }
    if (form.password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    setLoading(true);
    try {
      sessionStorage.setItem('gig_signup', JSON.stringify({
        full_name: form.full_name, phone: form.phone, account_type: form.account_type, city: form.city, zip: form.zip,
      }));
      await base44.auth.register({
        email: form.email,
        password: form.password,
        full_name: form.full_name,
        phone: form.phone,
        account_type: form.account_type,
      });
      setDone(true);
    } catch (err) {
      const message = err.response?.data?.message || err.response?.data?.error || err.message || 'Could not create your account.';
      if (String(message).toLowerCase().includes('exist')) {
        setError('An account with this email already exists. Sign in instead.');
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="container-gig flex min-h-[70vh] items-center justify-center py-16">
        <div className="w-full max-w-md rounded-2xl border border-black/10 bg-white p-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50"><Check className="h-6 w-6 text-emerald-600" /></span>
          <h1 className="mt-4 font-display text-xl font-extrabold">Account created</h1>
          <p className="mt-2 text-[13px] leading-relaxed text-brand-ink/55">
            Check your email to verify your address, then sign in to finish your {form.account_type === 'worker' ? 'worker' : 'customer'} profile.
          </p>
          <button
            onClick={() => base44.auth.redirectToLogin('/onboarding')}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-orange px-6 py-3 text-[13px] font-semibold text-white"
          >
            Continue to sign in <ArrowRight className="h-4 w-4" />
          </button>
          <Link to="/" className="mt-3 inline-block text-[12px] font-medium text-brand-ink/50">Back to GIG</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container-gig py-12 sm:py-16">
      <div className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-[0.85fr_1.15fr]">
        <div>
          <p className="eyebrow text-brand-orange">Create your account</p>
          <h1 className="mt-3 font-display text-[clamp(1.9rem,4vw,2.7rem)] font-black leading-[1.02] tracking-[-0.04em]">
            One account. Two ways to use GIG.
          </h1>
          <p className="mt-4 text-[13px] leading-relaxed text-brand-ink/55">
            Customers post jobs and book verified professionals. Workers find same-day and scheduled work.
            You choose your account type now — you can update your profile details any time.
          </p>
          <div className="mt-6 space-y-3">
            {[
              ['Customer', 'Post jobs, compare workers, approve completion and pay securely.', 'customer'],
              ['Worker', 'Build a verified profile, accept work and track earnings and payouts.', 'worker'],
            ].map(([label, copy, value]) => (
              <button
                key={value}
                type="button"
                onClick={() => update('account_type', value)}
                className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition ${
                  form.account_type === value ? 'border-brand-orange bg-orange-50/50' : 'border-black/10 bg-white hover:border-black/25'
                }`}
              >
                <span className={`mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg ${form.account_type === value ? 'bg-brand-orange text-white' : 'bg-brand-mist text-brand-ink/50'}`}>
                  {value === 'worker' ? <HardHat className="h-4 w-4" /> : <Briefcase className="h-4 w-4" />}
                </span>
                <span>
                  <span className="block text-[13.5px] font-semibold">{label}</span>
                  <span className="mt-0.5 block text-[11.5px] leading-relaxed text-brand-ink/55">{copy}</span>
                </span>
              </button>
            ))}
          </div>
          {user && (
            <p className="mt-5 rounded-lg border border-black/10 bg-brand-mist/60 p-3 text-[11.5px] leading-relaxed text-brand-ink/60">
              You're signed in as {user.email}. Submitting this form creates a new account — if you meant to finish this account, go to <Link to="/onboarding" className="font-semibold text-brand-orange">onboarding</Link>.
            </p>
          )}
        </div>

        <form onSubmit={submit} className="rounded-2xl border border-black/10 bg-white p-6 sm:p-8">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="text-[12px] font-medium text-brand-ink/60">Full name</label>
              <input required value={form.full_name} onChange={(e) => update('full_name', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 bg-white px-3 text-[13px] outline-none focus:border-brand-orange" />
            </div>
            <div>
              <label className="text-[12px] font-medium text-brand-ink/60">Email</label>
              <input required type="email" value={form.email} onChange={(e) => update('email', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
            </div>
            <div>
              <label className="text-[12px] font-medium text-brand-ink/60">Phone</label>
              <input required value={form.phone} onChange={(e) => update('phone', e.target.value)} placeholder="(602) 555-0123" className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
            </div>
            <div>
              <label className="text-[12px] font-medium text-brand-ink/60">City</label>
              <input required value={form.city} onChange={(e) => update('city', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
            </div>
            <div>
              <label className="text-[12px] font-medium text-brand-ink/60">ZIP code</label>
              <input required value={form.zip} onChange={(e) => update('zip', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
            </div>
            <div className="sm:col-span-2">
              <label className="text-[12px] font-medium text-brand-ink/60">Password</label>
              <input required type="password" minLength={8} value={form.password} onChange={(e) => update('password', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
              <p className="mt-1 text-[11px] text-brand-ink/40">At least 8 characters.</p>
            </div>
          </div>

          <label className="mt-5 flex items-start gap-2.5 text-[11.5px] leading-relaxed text-brand-ink/60">
            <input type="checkbox" checked={form.accepted} onChange={(e) => update('accepted', e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#FF6B00]" />
            <span>
              I agree to the <Link to="/terms" className="font-semibold text-brand-black underline">Terms of Service</Link> and{' '}
              <Link to="/privacy" className="font-semibold text-brand-black underline">Privacy Policy</Link>, and I confirm the information I provide is accurate.
            </span>
          </label>

          {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-orange px-6 py-3 text-[13px] font-semibold text-white disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {loading ? 'Creating account...' : `Create ${form.account_type} account`}
          </button>
          <p className="mt-3 text-center text-[11.5px] text-brand-ink/45">
            Already have an account?{' '}
            <button type="button" onClick={() => base44.auth.redirectToLogin('/onboarding')} className="font-semibold text-brand-orange">Sign in</button>
          </p>
        </form>
      </div>
    </div>
  );
}