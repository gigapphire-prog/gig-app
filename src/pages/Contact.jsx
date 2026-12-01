import { useEffect, useState } from 'react';
import { Check, Loader2, Mail, MapPin, MessageSquare } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';

export default function Contact() {
  const { user } = useAuth();
  const [settings, setSettings] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', topic: 'Customer support', message: '' });
  const [sent, setSent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    base44.entities.PlatformSettings.list('-created_date', 1).then((page) => setSettings((page.items || [])[0] || null));
  }, []);

  useEffect(() => {
    if (user) setForm((f) => ({ ...f, name: f.name || user.full_name || '', email: f.email || user.email || '' }));
  }, [user]);

  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await base44.entities.ContactMessage.create(form);
      setSent(true);
    } catch (err) {
      setError(err.message || 'Could not send your message');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container-gig grid gap-10 py-14 lg:grid-cols-[0.8fr_1.2fr]">
      <div>
        <p className="eyebrow text-brand-orange">Contact</p>
        <h1 className="mt-3 font-display text-[clamp(2rem,4vw,2.7rem)] font-black tracking-[-0.04em]">Talk to the GIG team.</h1>
        <p className="mt-4 text-[13px] leading-relaxed text-brand-ink/55">
          Questions about booking, verification, payments or your account? Send a message and it lands directly with platform
          administration.
        </p>
        <div className="mt-7 space-y-3 text-[12.5px] text-brand-ink/60">
          <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-brand-orange" /> Serving all 50 states · bookings open as each state is approved</p>
          {settings?.support_email ? (
            <p className="flex items-center gap-2"><Mail className="h-4 w-4 text-brand-orange" /> {settings.support_email}</p>
          ) : (
            <p className="flex items-center gap-2"><MessageSquare className="h-4 w-4 text-brand-orange" /> Messages are reviewed in the GIG admin inbox</p>
          )}
        </div>
        {settings?.announcement && (
          <div className="mt-6 rounded-xl border border-brand-orange/25 bg-orange-50/60 p-4 text-[12px] leading-relaxed text-brand-ink/70">
            {settings.announcement}
          </div>
        )}
      </div>

      {sent ? (
        <div className="rounded-2xl border border-black/10 bg-white p-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50"><Check className="h-6 w-6 text-emerald-600" /></span>
          <h2 className="mt-4 font-display text-lg font-extrabold">Message received</h2>
          <p className="mt-2 text-[13px] text-brand-ink/55">A GIG administrator will review your message. We'll follow up at {form.email}.</p>
        </div>
      ) : (
        <form onSubmit={submit} className="rounded-2xl border border-black/10 bg-white p-6 sm:p-8">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-[12px] font-medium text-brand-ink/60">Name</label>
              <input required value={form.name} onChange={(e) => update('name', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
            </div>
            <div>
              <label className="text-[12px] font-medium text-brand-ink/60">Email</label>
              <input required type="email" value={form.email} onChange={(e) => update('email', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
            </div>
            <div>
              <label className="text-[12px] font-medium text-brand-ink/60">Phone (optional)</label>
              <input value={form.phone} onChange={(e) => update('phone', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
            </div>
            <div>
              <label className="text-[12px] font-medium text-brand-ink/60">Topic</label>
              <select value={form.topic} onChange={(e) => update('topic', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 bg-white px-3 text-[13px] outline-none focus:border-brand-orange">
                {['Customer support', 'Worker verification', 'Payments and payouts', 'Report an issue', 'Partnerships'].map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="text-[12px] font-medium text-brand-ink/60">Message</label>
              <textarea required rows={6} value={form.message} onChange={(e) => update('message', e.target.value)} className="mt-1 w-full rounded-lg border border-black/10 p-3 text-[13px] outline-none focus:border-brand-orange" />
            </div>
          </div>
          {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}
          <button type="submit" disabled={saving} className="mt-5 inline-flex items-center gap-2 rounded-full bg-brand-orange px-6 py-3 text-[13px] font-semibold text-white disabled:opacity-60">
            {saving && <Loader2 className="h-4 w-4 animate-spin" />} Send message
          </button>
        </form>
      )}
    </div>
  );
}