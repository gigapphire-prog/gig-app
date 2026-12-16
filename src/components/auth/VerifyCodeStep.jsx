import { useState } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { Check, Loader2 } from 'lucide-react';

export default function VerifyCodeStep({ email, password, accountType }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const verify = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (code.trim().length !== 6) {
      setError('Enter the 6-digit code from your email.');
      return;
    }
    setLoading(true);
    try {
      await base44.auth.verifyOtp({ email, otpCode: code.trim() });
      await base44.auth.loginViaEmailPassword(email, password);
      window.location.assign('/onboarding');
    } catch (err) {
      const message = err.response?.data?.message || err.response?.data?.error || err.message || '';
      setError(/invalid|expired/i.test(message)
        ? 'That code is wrong or has expired. Request a new one below.'
        : message || 'We could not verify that code.');
      setLoading(false);
    }
  };

  const resend = async () => {
    setError('');
    setNotice('');
    setResending(true);
    try {
      await base44.auth.resendOtp(email);
      setNotice('A new code is on its way. It can take a minute to arrive.');
    } catch (err) {
      setError(err.message || 'Could not resend the code.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="container-gig flex min-h-[70vh] items-center justify-center py-16">
      <div className="w-full max-w-md rounded-2xl border border-black/10 bg-white p-6 sm:p-8">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50">
          <Check className="h-6 w-6 text-emerald-600" />
        </span>
        <h1 className="mt-4 font-display text-xl font-extrabold">Check your email</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-brand-ink/55">
          We sent a 6-digit verification code to <span className="font-semibold text-brand-black">{email}</span>.
          Enter it below to activate your {accountType === 'worker' ? 'worker' : 'customer'} account.
        </p>

        <form onSubmit={verify} className="mt-5">
          <label className="text-[12px] font-medium text-brand-ink/60">Verification code</label>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="123456"
            className="mt-1 h-12 w-full rounded-lg border border-black/10 px-3 text-center font-display text-[20px] font-bold tracking-[0.35em] outline-none focus:border-brand-orange"
          />

          {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}
          {notice && <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">{notice}</p>}

          <button
            type="submit"
            disabled={loading}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-orange px-6 py-3 text-[13px] font-semibold text-white disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {loading ? 'Verifying...' : 'Verify and continue'}
          </button>
        </form>

        <div className="mt-4 flex flex-col items-center gap-2 text-[11.5px]">
          <button type="button" onClick={resend} disabled={resending} className="font-semibold text-brand-orange disabled:opacity-60">
            {resending ? 'Sending a new code...' : "Didn't get it? Send a new code"}
          </button>
          <p className="text-center leading-relaxed text-brand-ink/45">
            No email after a few minutes? Check your spam folder. Wrong address?{' '}
            <Link to="/register" className="font-semibold text-brand-black underline">Start over</Link>
          </p>
          <button type="button" onClick={() => base44.auth.redirectToLogin('/onboarding')} className="font-medium text-brand-ink/50">
            Already verified? Sign in
          </button>
        </div>
      </div>
    </div>
  );
}