import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Loader2, Upload, ArrowRight, BadgeCheck, Crown } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import PageHead from '@/components/gig/PageHead';
import StatusBadge from '@/components/gig/StatusBadge';
import StateSelect from '@/components/gig/StateSelect';
import StateMultiSelect from '@/components/gig/StateMultiSelect';
import { CITY_SUGGESTIONS, money, formatDate } from '@/lib/gig';
import { stateName } from '@/lib/states';

export default function WorkerProfileEdit() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [profile, setProfile] = useState(null);
  const [trades, setTrades] = useState([]);
  const [settings, setSettings] = useState(null);
  const [form, setForm] = useState({
    full_name: '', photo_url: '', headline: '', bio: '', city: '', state: '', service_states: [], zip: '', service_radius: 25,
    trades: [], skills: '', years_experience: '', hourly_rate: '', pricing_type: 'hourly',
    accepts_same_day: true, accepts_advance: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [subNote, setSubNote] = useState('');
  const [subBusy, setSubBusy] = useState(false);
  const [subInfo, setSubInfo] = useState(null);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [p, t, s] = await Promise.all([
        base44.entities.WorkerProfile.filter({ user_id: user.id }),
        base44.entities.TradeCategory.filter({ active: true }, { sort: 'sort_order' }),
        base44.entities.PlatformSettings.list('-created_date', 1),
      ]);
      const prof = (p.items || [])[0] || null;
      setProfile(prof);
      setTrades(t.items || []);
      setSettings((s.items || [])[0] || null);
      if (prof) {
        setForm({
          full_name: prof.full_name || user.full_name || '',
          photo_url: prof.photo_url || '',
          headline: prof.headline || '',
          bio: prof.bio || '',
          city: prof.city || user.city || '',
          state: prof.state || '',
          service_states: prof.service_states || (prof.state ? [prof.state] : []),
          zip: prof.zip || user.zip || '',
          service_radius: prof.service_radius || 25,
          trades: prof.trades || [],
          skills: (prof.skills || []).join(', '),
          years_experience: prof.years_experience || '',
          hourly_rate: prof.hourly_rate || '',
          pricing_type: prof.pricing_type || 'hourly',
          accepts_same_day: prof.accepts_same_day !== false,
          accepts_advance: prof.accepts_advance !== false,
        });
      }
      setLoading(false);
    };
    load();
  }, [user]);

  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const toggleTrade = (name) => setForm((f) => ({ ...f, trades: f.trades.includes(name) ? f.trades.filter((t) => t !== name) : [...f.trades, name] }));

  const uploadPhoto = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await base44.integrations.Core.UploadPublicFile({ file });
      update('photo_url', res.file_url);
    } catch (e) {
      setError('Could not upload that photo.');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const payload = {
        full_name: form.full_name,
        photo_url: form.photo_url,
        headline: form.headline,
        bio: form.bio,
        city: form.city,
        state: form.state,
        state_name: stateName(form.state),
        service_states: form.service_states,
        zip: form.zip,
        service_radius: Number(form.service_radius) || 25,
        trades: form.trades,
        skills: form.skills ? form.skills.split(',').map((s) => s.trim()).filter(Boolean) : [],
        years_experience: Number(form.years_experience) || 0,
        hourly_rate: Number(form.hourly_rate) || 0,
        pricing_type: form.pricing_type,
        accepts_same_day: form.accepts_same_day,
        accepts_advance: form.accepts_advance,
        profile_complete: Boolean(form.headline && form.trades.length && form.hourly_rate),
      };
      if (profile) {
        const updated = await base44.entities.WorkerProfile.update(profile.id, payload);
        setProfile(updated);
      } else {
        const created = await base44.entities.WorkerProfile.create({
          ...payload, user_id: user.id, email: user.email, verification_status: 'not_submitted', account_status: 'active',
        });
        setProfile(created);
      }
      setMessage('Worker profile saved.');
    } catch (err) {
      setError(err.message || 'Could not save your profile');
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    base44.functions.invoke('subscriptionOps', { action: 'status' })
      .then((res) => setSubInfo(res.data || null))
      .catch(() => {});
  }, [user]);

  const manageSubscription = async (action) => {
    setSubBusy(true);
    setSubNote('');
    try {
      const res = await base44.functions.invoke('subscriptionOps', { action });
      if (res.data?.error) { setSubNote(res.data.error); return; }
      const p = await base44.entities.WorkerProfile.filter({ user_id: user.id });
      setProfile((p.items || [])[0] || null);
      const status = await base44.functions.invoke('subscriptionOps', { action: 'status' });
      setSubInfo(status.data || null);
      setSubNote(action === 'cancel' ? 'Subscription cancelled.' : 'Free trial started.');
    } catch (err) {
      setSubNote(err.response?.data?.error || err.message || 'Could not update the subscription.');
    } finally {
      setSubBusy(false);
    }
  };

  const subscription = subInfo?.subscription || null;
  const trialUsed = Boolean(subInfo?.trial_used) || Boolean(subscription?.trial_started_at);

  const subscribe = async () => {
    setSubBusy(true);
    setSubNote('');
    try {
      const { launchCheckout } = await import('@/lib/checkout');
      await launchCheckout(async () => {
        const res = await base44.functions.invoke('create-checkout', { kind: 'subscription' });
        if (res.data?.error) throw new Error(res.data.error);
        return res.data?.url || res.data?.redirectUrl;
      });
    } catch (err) {
      setSubNote(err.response?.data?.error || err.message || 'Subscription checkout is not available yet.');
    } finally {
      setSubBusy(false);
    }
  };

  useEffect(() => {
    if (params.get('subscription') !== 'success' || !user) return;
    base44.functions.invoke('confirmPayment', {})
      .then(async () => {
        const p = await base44.entities.WorkerProfile.filter({ user_id: user.id });
        const prof = (p.items || [])[0] || null;
        setProfile(prof);
        setMessage('Subscription checkout completed. Status updates once Base44 Payments confirms the payment.');
      })
      .catch(() => setMessage('Subscription checkout completed. Refresh in a moment to see the updated status.'));
  }, [params, user]);

  if (loading) return <div className="h-72 animate-pulse rounded-xl bg-white" />;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHead
        eyebrow="Worker profile"
        title="Your public worker profile"
        subtitle="This is what customers see when they compare professionals. Verified profiles show approved credentials."
        actions={<Link to="/availability" className="rounded-full border border-black/10 bg-white px-4 py-2.5 text-[12.5px] font-semibold">Availability</Link>}
      />

      <form onSubmit={save} className="space-y-5">
        <section className="rounded-xl border border-black/10 bg-white p-5">
          <div className="flex flex-wrap items-center gap-4">
            {form.photo_url ? (
              <img src={form.photo_url} alt="Profile" className="h-20 w-20 rounded-2xl object-cover" />
            ) : (
              <span className="flex h-20 w-20 items-center justify-center rounded-2xl bg-brand-mist text-brand-ink/30">{form.full_name.slice(0, 1) || 'G'}</span>
            )}
            <div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-black/10 px-4 py-2 text-[11.5px] font-semibold">
                {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />} {uploading ? 'Uploading...' : 'Upload profile photo'}
                <input type="file" accept="image/*" className="hidden" onChange={uploadPhoto} disabled={uploading} />
              </label>
              <p className="mt-1.5 text-[10.5px] text-brand-ink/40">Profile photos are stored publicly — anyone with the link can open them.</p>
            </div>
            <div className="ml-auto text-right">
              <p className="text-[10.5px] uppercase tracking-wider text-brand-ink/40">Verification</p>
              <div className="mt-1"><StatusBadge status={profile?.verification_status || 'not_submitted'} /></div>
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-[12px] font-medium text-brand-ink/60">Full legal name</label>
              <input required value={form.full_name} onChange={(e) => update('full_name', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
            </div>
            <div>
              <label className="text-[12px] font-medium text-brand-ink/60">Headline</label>
              <input value={form.headline} onChange={(e) => update('headline', e.target.value)} placeholder="Licensed HVAC technician · 12 years" className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
            </div>
            <div className="sm:col-span-2">
              <label className="text-[12px] font-medium text-brand-ink/60">About your work</label>
              <textarea rows={4} value={form.bio} onChange={(e) => update('bio', e.target.value)} className="mt-1 w-full rounded-lg border border-black/10 p-3 text-[13px] outline-none focus:border-brand-orange" />
            </div>
            <div>
              <label className="text-[12px] font-medium text-brand-ink/60">Home state</label>
              <div className="mt-1">
                <StateSelect value={form.state} onChange={(v) => update('state', v)} />
              </div>
            </div>
            <div>
              <label className="text-[12px] font-medium text-brand-ink/60">City</label>
              <input value={form.city} onChange={(e) => update('city', e.target.value)} list="worker-city-suggestions" placeholder="City" className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
              <datalist id="worker-city-suggestions">
                {CITY_SUGGESTIONS.map((c) => <option key={c} value={c} />)}
              </datalist>
            </div>
            <div>
              <label className="text-[12px] font-medium text-brand-ink/60">ZIP code</label>
              <input value={form.zip} onChange={(e) => update('zip', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
            </div>
            <div>
              <label className="text-[12px] font-medium text-brand-ink/60">Service radius (miles)</label>
              <input type="number" value={form.service_radius} onChange={(e) => update('service_radius', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
            </div>
            <div>
              <label className="text-[12px] font-medium text-brand-ink/60">Years of experience</label>
              <input type="number" value={form.years_experience} onChange={(e) => update('years_experience', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
            </div>
            <div className="sm:col-span-2">
              <label className="text-[12px] font-medium text-brand-ink/60">Operating states</label>
              <p className="mt-0.5 text-[10.5px] text-brand-ink/40">You only see and can claim jobs in these states. GIG only shows work in states it has approved.</p>
              <div className="mt-1.5">
                <StateMultiSelect value={form.service_states} onChange={(v) => update('service_states', v)} />
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-black/10 bg-white p-5">
          <p className="font-display text-[15px] font-extrabold">Trades & skills</p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {trades.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => toggleTrade(t.name)}
                className={`rounded-lg border p-3 text-left text-[11.5px] font-semibold transition ${form.trades.includes(t.name) ? 'border-brand-orange bg-orange-50/60 text-brand-black' : 'border-black/10 text-brand-ink/60 hover:border-black/25'}`}
              >
                {t.name}
                {t.requires_license && <span className="mt-0.5 block text-[9.5px] font-medium uppercase tracking-wider text-brand-orange">License required</span>}
              </button>
            ))}
          </div>
          {form.trades.includes('Automotive') && (
            <div className="mt-3 rounded-lg border border-brand-orange/40 bg-orange-50/50 p-3">
              <p className="text-[12px] font-semibold">Operating regions & automotive licensing</p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-brand-ink/60">Automotive work is licensed per city, county and service. Add every region you work in and the services you perform so GIG can work out your exact requirements.</p>
              <Link to="/automotive-compliance" className="mt-2 inline-flex h-8 items-center gap-1 rounded-lg bg-brand-black px-3 text-[11.5px] font-semibold text-white">
                Set up operating regions <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          )}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="text-[12px] font-medium text-brand-ink/60">Skills (comma separated)</label>
              <input value={form.skills} onChange={(e) => update('skills', e.target.value)} placeholder="AC install, brazing, diagnostics" className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
            </div>
            <div>
              <label className="text-[12px] font-medium text-brand-ink/60">Rate (USD)</label>
              <input type="number" value={form.hourly_rate} onChange={(e) => update('hourly_rate', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
            </div>
            <div>
              <label className="text-[12px] font-medium text-brand-ink/60">Pricing</label>
              <select value={form.pricing_type} onChange={(e) => update('pricing_type', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 bg-white px-3 text-[13px] outline-none focus:border-brand-orange">
                <option value="hourly">Hourly rate</option>
                <option value="job">Job-based pricing</option>
              </select>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-4">
            <label className="inline-flex items-center gap-2 text-[12px] text-brand-ink/60">
              <input type="checkbox" checked={form.accepts_same_day} onChange={(e) => update('accepts_same_day', e.target.checked)} className="h-4 w-4 accent-[#FF6B00]" /> Accept same-day work
            </label>
            <label className="inline-flex items-center gap-2 text-[12px] text-brand-ink/60">
              <input type="checkbox" checked={form.accepts_advance} onChange={(e) => update('accepts_advance', e.target.checked)} className="h-4 w-4 accent-[#FF6B00]" /> Accept advance bookings
            </label>
          </div>
        </section>

        {message && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">{message}</p>}
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}

        <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-brand-orange px-6 py-3 text-[13px] font-semibold text-white disabled:opacity-60">
          {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save worker profile
        </button>
      </form>

      {settings?.subscriptions_enabled && (
        <section className="mt-5 rounded-xl border border-black/10 bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-2 font-display text-[15px] font-extrabold"><Crown className="h-4 w-4 text-brand-orange" /> Worker subscription</p>
              <p className="mt-1 text-[12px] leading-relaxed text-brand-ink/55">
                Optional {money(settings.subscription_price)}/month membership. {settings.subscription_required ? 'A subscription is currently required to accept work.' : 'A subscription is not required to accept work.'}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10.5px] uppercase tracking-wider text-brand-ink/40">Status</p>
              <div className="mt-1"><StatusBadge status={profile?.subscription_status || 'none'} label={profile?.subscription_status === 'none' ? 'Not subscribed' : undefined} /></div>
            </div>
          </div>
          {subscription && ['active', 'trialing', 'promo'].includes(subscription.status) ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {subscription.status === 'trialing' && subscription.trial_ends_at && (
                <span className="rounded-full bg-blue-50 px-3 py-1.5 text-[11px] font-semibold text-blue-700">Trial ends {formatDate(subscription.trial_ends_at)}</span>
              )}
              <button onClick={() => manageSubscription('cancel')} disabled={subBusy} className="inline-flex items-center gap-1.5 rounded-full border border-black/10 px-4 py-2.5 text-[12px] font-semibold disabled:opacity-60">
                {subBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null} Cancel subscription
              </button>
            </div>
          ) : (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {Number(settings?.trial_days || 0) > 0 && !trialUsed && (
                <button onClick={() => manageSubscription('start_trial')} disabled={subBusy} className="inline-flex items-center gap-1.5 rounded-full bg-brand-orange px-4 py-2.5 text-[12px] font-semibold text-white disabled:opacity-60">
                  {subBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Crown className="h-3.5 w-3.5" />} Start {Number(settings?.trial_days || 3)}-day free trial
                </button>
              )}
              <button onClick={subscribe} disabled={subBusy} className="inline-flex items-center gap-1.5 rounded-full border border-black/10 px-4 py-2.5 text-[12px] font-semibold disabled:opacity-60">
                <BadgeCheck className="h-3.5 w-3.5" /> Subscribe {money(settings?.worker_license_price ?? 20)}/mo
              </button>
            </div>
          )}
          {subNote && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[11.5px] text-amber-800">{subNote}</p>}
          <p className="mt-2 text-[10.5px] text-brand-ink/40">This membership unlocks licensed and regulated work at {money(settings?.worker_license_price ?? 20)}/month after the free trial. General labor stays free without a membership, and billing starts only when the trial ends.</p>
        </section>
      )}

      <div className="mt-5">
        <Link to="/verification" className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-brand-orange">
          Continue to verification <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}