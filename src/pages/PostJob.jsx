import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, Upload, X, ArrowRight, ShieldCheck } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import PageHead from '@/components/gig/PageHead';
import TradeIcon from '@/components/gig/TradeIcon';
import StateSelect from '@/components/gig/StateSelect';
import CompliancePanel from '@/components/gig/CompliancePanel';
import CustomerPolicyPanel from '@/components/gig/CustomerPolicyPanel';
import { CITY_SUGGESTIONS, SCHEDULE_OPTIONS, isoForSchedule, money, formatTime } from '@/lib/gig';
import { stateName } from '@/lib/states';
import { AUTO_SERVICES } from '@/lib/automotive';

export default function PostJob() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const workerId = params.get('worker');
  const [trades, setTrades] = useState([]);
  const [settings, setSettings] = useState(null);
  const [worker, setWorker] = useState(null);
  const [profile, setProfile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [photos, setPhotos] = useState([]);
  const [compliance, setCompliance] = useState(null);
  const [checking, setChecking] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [form, setForm] = useState({
    title: '', trade: '', auto_service: '', description: '', address: '', city: '', state: '', zip: '',
    schedule_option: 'future', preferred_date: isoForSchedule('future'), preferred_time: '09:00',
    duration_hours: 2, budget: '', urgency: 'scheduled', required_skills: '', instructions: '',
    permit_required: false, permit_number: '', permit_authority: '',
    booking_mode: workerId ? 'direct' : 'post_job',
  });

  useEffect(() => {
    const load = async () => {
      const [t, s] = await Promise.all([
        base44.entities.TradeCategory.filter({ active: true }, { sort: 'sort_order' }),
        base44.entities.PlatformSettings.list('-created_date', 1),
      ]);
      setTrades(t.items || []);
      setSettings((s.items || [])[0] || null);
      if (user) {
        const p = await base44.entities.CustomerProfile.filter({ user_id: user.id });
        setProfile((p.items || [])[0] || null);
      }
      if (workerId) {
        const res = await base44.functions.invoke('browseWorkers', { id: workerId });
        setWorker(res.data?.worker || null);
      }
    };
    load();
  }, [user, workerId]);

  useEffect(() => {
    if (!form.state || !form.trade) { setCompliance(null); return; }
    let active = true;
    setChecking(true);
    const timer = setTimeout(async () => {
      const res = await base44.functions.invoke('complianceOps', { action: 'check', state: form.state, trade: form.trade, city: form.city });
      if (active) { setCompliance(res.data?.compliance || null); setChecking(false); }
    }, 300);
    return () => { active = false; clearTimeout(timer); };
  }, [form.state, form.trade, form.city]);

  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const chooseSchedule = (option) => {
    setForm((f) => ({
      ...f,
      schedule_option: option,
      preferred_date: isoForSchedule(option, f.preferred_date),
      urgency: option === 'today' ? 'same_day' : option === 'tomorrow' ? 'next_day' : 'scheduled',
    }));
  };

  const upload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await base44.integrations.Core.UploadPrivateFile({ file });
      setPhotos((p) => [...p, { file_uri: res.file_uri, file_name: file.name }]);
    } catch (e) {
      setError('Could not upload that file. Try a smaller image.');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.trade) { setError('Choose a trade for this job.'); return; }
    if (form.trade === 'Automotive' && !form.auto_service) { setError('Choose the automotive service being performed so licensing can be checked.'); return; }
    if (!form.state) { setError('Choose the state where the work happens.'); return; }
    if (!compliance?.allowed) { setError(compliance?.reason || 'Check the service location and trade before posting.'); return; }
    if (needsMembership && !customerMember) {
      setError(`Licensed services need the Customer Licensed Services membership at ${money(customerPrice)}/month after a free trial. General labor stays free.`);
      return;
    }
    if (!form.budget || Number(form.budget) <= 0) { setError('Add a budget for the job.'); return; }
    if (!accepted) { setError('Please confirm you reviewed the service terms and cancellation policy.'); return; }
    setSaving(true);
    try {
      const preferredDate = isoForSchedule(form.schedule_option, form.preferred_date);
      const job = await base44.entities.Job.create({
        customer_id: user.id,
        customer_email: user.email,
        customer_name: profile?.full_name || user.full_name || user.email,
        customer_phone: profile?.phone || user.phone || '',
        title: form.title,
        trade: form.trade,
        auto_service: form.trade === 'Automotive' ? form.auto_service : '',
        description: form.description,
        address: form.address,
        city: form.city,
        state: form.state,
        state_name: stateName(form.state),
        zip: form.zip,
        compliance_status: 'cleared',
        compliance_snapshot: compliance.reason,
        compliance_checked_at: new Date().toISOString(),
        policy_snapshot: JSON.stringify(compliance.policies || {}),
        policies_acknowledged_at: new Date().toISOString(),
        preferred_date: preferredDate,
        preferred_time: form.preferred_time,
        duration_hours: Number(form.duration_hours),
        budget: Number(form.budget),
        urgency: form.urgency,
        schedule_option: form.schedule_option,
        photos: photos.map((p) => p.file_uri),
        required_skills: form.required_skills ? form.required_skills.split(',').map((s) => s.trim()).filter(Boolean) : [],
        instructions: form.instructions,
        permit_required: !!form.permit_required,
        permit_status: form.permit_required ? 'required' : 'not_required',
        permit_number: form.permit_number || '',
        permit_authority: form.permit_authority || '',
        booking_mode: form.booking_mode,
        status: 'posted',
        payment_status: 'unpaid',
        scheduled_start: `${preferredDate}T${form.preferred_time}:00`,
        commission_rate: commissionRate,
      });

      if (photos.length) {
        await base44.entities.JobAttachment.bulkCreate(photos.map((p) => ({
          job_id: job.id, file_uri: p.file_uri, file_name: p.file_name, uploaded_by_id: user.id,
        })));
      }

      const acceptedAt = new Date().toISOString();
      const policySnapshot = JSON.stringify(compliance.policies || {});
      await base44.entities.AgreementAcceptance.bulkCreate(['customer_terms', 'service_waiver', 'cancellation_policy'].map((type) => ({
        user_id: user.id,
        user_email: user.email,
        user_name: profile?.full_name || user.full_name || user.email,
        role: 'customer',
        agreement_type: type,
        version: '1.0',
        accepted_at: acceptedAt,
        job_id: job.id,
        job_title: job.title,
        state: form.state,
        trade: form.trade,
        policy_snapshot: policySnapshot,
      })));

      // Let verified workers whose trade and states match know about the new job.
      base44.functions.invoke('notifyJobPosted', { job_id: job.id }).catch(() => {});

      if (workerId) {
        const res = await base44.functions.invoke('claimJob', { action: 'book', job_id: job.id, worker_id: workerId });
        if (res.data?.error) {
          setError(`Job posted, but the direct booking could not complete: ${res.data.error}`);
          setTimeout(() => navigate(`/jobs/${job.id}`), 1800);
          return;
        }
      }
      navigate(`/jobs/${job.id}`);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Could not post the job');
    } finally {
      setSaving(false);
    }
  };

  const tradeCategory = trades.find((t) => t.name === form.trade);
  const serviceClass = tradeCategory?.service_class || (tradeCategory?.requires_license ? 'licensed' : 'general_labor');
  const needsMembership = serviceClass === 'licensed' || serviceClass === 'restricted';
  const customerMember = ['active', 'trialing', 'promo'].includes(profile?.subscription_status || '');
  const customerPrice = Number(settings?.subscription_price ?? 14.99);
  // General labor carries GIG's commission; licensed work is covered by the membership.
  const commissionRate = needsMembership
    ? Number(settings?.licensed_commission_rate ?? 0)
    : Number(settings?.general_labor_commission_rate ?? 10);
  const commission = form.budget ? Math.round(Number(form.budget) * (commissionRate / 100) * 100) / 100 : 0;

  return (
    <div className="mx-auto max-w-5xl">
      <PageHead
        eyebrow="Post a job"
        title={worker ? `Book ${worker.full_name}` : 'Tell us what needs doing.'}
        subtitle={worker ? 'Your request goes straight to this verified professional. Review the details before confirming.' : 'Choose a trade, set a schedule and budget, then let qualified workers come to you.'}
      />

      {worker && (
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-brand-orange/30 bg-orange-50/50 p-4">
          {worker.photo_url ? <img src={worker.photo_url} alt={worker.full_name} className="h-11 w-11 rounded-full object-cover" /> : null}
          <div>
            <p className="text-[13px] font-semibold">{worker.full_name}</p>
            <p className="text-[11.5px] text-brand-ink/55">{(worker.trades || []).join(' · ')} · {money(worker.hourly_rate)}/{worker.pricing_type === 'job' ? 'job' : 'hr'}</p>
          </div>
          <ShieldCheck className="ml-auto h-5 w-5 text-brand-orange" />
        </div>
      )}

      <form onSubmit={submit} className="grid gap-5 lg:grid-cols-[1.4fr_0.6fr]">
        <div className="space-y-5">
          <section className="rounded-xl border border-black/10 bg-white p-5">
            <p className="font-display text-[15px] font-extrabold">Job details</p>
            <div className="mt-4 grid gap-4">
              <div>
                <label className="text-[12px] font-medium text-brand-ink/60">Job title</label>
                <input required value={form.title} onChange={(e) => update('title', e.target.value)} placeholder="e.g. Replace kitchen faucet" className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
              </div>
              <div>
                <label className="text-[12px] font-medium text-brand-ink/60">Trade category</label>
                <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {trades.map((t) => (
                    <button
                      type="button"
                      key={t.id}
                      onClick={() => update('trade', t.name)}
                      className={`flex flex-col items-start gap-1.5 rounded-lg border p-2.5 text-left transition ${form.trade === t.name ? 'border-brand-orange bg-orange-50/50' : 'border-black/10 hover:border-black/25'}`}
                    >
                      <TradeIcon trade={t.name} size="sm" />
                      <span className="text-[11px] font-semibold leading-tight">{t.name}</span>
                    </button>
                  ))}
                </div>
                {form.trade === 'Automotive' && (
                  <div className="mt-3 rounded-lg border border-black/10 bg-brand-mist/60 p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-ink/50">Automotive service</p>
                    <p className="mt-1 text-[11px] text-brand-ink/55">Licensing is checked per service for this location. Only workers cleared for this exact service can take the job.</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {AUTO_SERVICES.map((s) => (
                        <button
                          key={s.slug}
                          type="button"
                          onClick={() => update('auto_service', s.slug)}
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${form.auto_service === s.slug ? 'border-brand-orange bg-brand-orange text-white' : 'border-black/15 bg-white text-brand-ink/70 hover:border-black/30'}`}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {trades.find((t) => t.name === form.trade)?.requires_license && (
                  <p className="mt-2 rounded-lg bg-brand-mist px-3 py-2 text-[11px] text-brand-ink/60">
                    This is a regulated trade. Only workers with an approved credential for {form.trade} can be assigned.
                  </p>
                )}
                {needsMembership && !customerMember && (
                  <div className="mt-2 rounded-lg border border-brand-orange/40 bg-orange-50/60 p-3">
                    <p className="text-[11.5px] font-semibold">Licensed services need a membership</p>
                    <p className="mt-1 text-[11px] leading-relaxed text-brand-ink/60">
                      {form.trade} is a licensed service. Posting it requires the Customer Licensed Services membership at {money(customerPrice)}/month after a {Number(settings?.trial_days || 3)}-day free trial. General labor stays free.
                    </p>
                    <button type="button" onClick={() => navigate('/subscription')} className="mt-2 inline-flex h-8 items-center rounded-full bg-brand-black px-3 text-[11.5px] font-semibold text-white">
                      View membership
                    </button>
                  </div>
                )}
              </div>
              <div>
                <label className="text-[12px] font-medium text-brand-ink/60">Describe the work</label>
                <textarea required rows={5} value={form.description} onChange={(e) => update('description', e.target.value)} placeholder="What needs to be done, any access notes, and what a finished job looks like." className="mt-1 w-full rounded-lg border border-black/10 p-3 text-[13px] outline-none focus:border-brand-orange" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[12px] font-medium text-brand-ink/60">Street address</label>
                  <input required value={form.address} onChange={(e) => update('address', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
                </div>
                <div>
                  <label className="text-[12px] font-medium text-brand-ink/60">State</label>
                  <div className="mt-1">
                    <StateSelect value={form.state} onChange={(v) => update('state', v)} />
                  </div>
                </div>
                <div>
                  <label className="text-[12px] font-medium text-brand-ink/60">City or local jurisdiction</label>
                  <input required value={form.city} onChange={(e) => update('city', e.target.value)} list="gig-city-suggestions" placeholder="City" className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
                  <datalist id="gig-city-suggestions">
                    {CITY_SUGGESTIONS.map((c) => <option key={c} value={c} />)}
                  </datalist>
                </div>
                <div>
                  <label className="text-[12px] font-medium text-brand-ink/60">ZIP code</label>
                  <input required value={form.zip} onChange={(e) => update('zip', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
                </div>
                <div>
                  <label className="text-[12px] font-medium text-brand-ink/60">Estimated duration (hours)</label>
                  <input type="number" min="0.5" step="0.5" value={form.duration_hours} onChange={(e) => update('duration_hours', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
                </div>
              </div>
              <CompliancePanel compliance={compliance} loading={checking} />
              <CustomerPolicyPanel compliance={compliance} loading={checking} />
            </div>
          </section>

          <section className="rounded-xl border border-black/10 bg-white p-5">
            <p className="font-display text-[15px] font-extrabold">Schedule</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {SCHEDULE_OPTIONS.map((o) => (
                <button
                  type="button"
                  key={o.value}
                  onClick={() => chooseSchedule(o.value)}
                  className={`rounded-full border px-3.5 py-2 text-[11.5px] font-semibold transition ${form.schedule_option === o.value ? 'border-brand-black bg-brand-black text-white' : 'border-black/10 bg-white text-brand-ink/65 hover:border-black/30'}`}
                >
                  {o.label}
                </button>
              ))}
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div>
                <label className="text-[12px] font-medium text-brand-ink/60">Date</label>
                <input type="date" value={form.preferred_date} onChange={(e) => update('preferred_date', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
              </div>
              <div>
                <label className="text-[12px] font-medium text-brand-ink/60">Start time</label>
                <input type="time" value={form.preferred_time} onChange={(e) => update('preferred_time', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
              </div>
              <div>
                <label className="text-[12px] font-medium text-brand-ink/60">Urgency</label>
                <select value={form.urgency} onChange={(e) => update('urgency', e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-black/10 bg-white px-3 text-[13px] outline-none focus:border-brand-orange">
                  <option value="same_day">Same day</option>
                  <option value="next_day">Tomorrow</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="flexible">Flexible</option>
                </select>
              </div>
            </div>
            <p className="mt-2 text-[11px] text-brand-ink/40">Times are scheduled in the service location's local time.</p>
          </section>

          <section className="rounded-xl border border-black/10 bg-white p-5">
            <p className="font-display text-[15px] font-extrabold">Requirements & files</p>
            <div className="mt-4 grid gap-4">
              <div>
                <label className="text-[12px] font-medium text-brand-ink/60">Required skills (comma separated)</label>
                <input value={form.required_skills} onChange={(e) => update('required_skills', e.target.value)} placeholder="e.g. PEX, water heater install" className="mt-1 h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
              </div>
              <div>
                <label className="text-[12px] font-medium text-brand-ink/60">Additional instructions</label>
                <textarea rows={3} value={form.instructions} onChange={(e) => update('instructions', e.target.value)} className="mt-1 w-full rounded-lg border border-black/10 p-3 text-[13px] outline-none focus:border-brand-orange" />
              </div>
              <div>
                <label className="text-[12px] font-medium text-brand-ink/60">Does this job need a permit?</label>
                <div className="mt-1.5 flex gap-2">
                  <button type="button" onClick={() => update('permit_required', false)} className={form.permit_required ? "rounded-lg border border-black/10 px-3 py-2 text-[11.5px] font-semibold text-brand-ink/60" : "rounded-lg bg-brand-black px-3 py-2 text-[11.5px] font-semibold text-white"}>No permit needed</button>
                  <button type="button" onClick={() => update('permit_required', true)} className={form.permit_required ? "rounded-lg bg-brand-black px-3 py-2 text-[11.5px] font-semibold text-white" : "rounded-lg border border-black/10 px-3 py-2 text-[11.5px] font-semibold text-brand-ink/60"}>Permit required</button>
                </div>
                {form.permit_required && (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <input value={form.permit_number} onChange={(e) => update('permit_number', e.target.value)} placeholder="Permit number (if issued)" className="h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
                    <input value={form.permit_authority} onChange={(e) => update('permit_authority', e.target.value)} placeholder="Issuing city or county" className="h-11 w-full rounded-lg border border-black/10 px-3 text-[13px] outline-none focus:border-brand-orange" />
                  </div>
                )}
                <p className="mt-2 text-[11px] text-brand-ink/40">A job that needs a permit cannot be booked or started until GIG verifies it.</p>
              </div>
              <div>
                <label className="text-[12px] font-medium text-brand-ink/60">Photos (optional)</label>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-black/20 px-3 py-2 text-[11.5px] font-medium text-brand-ink/60 hover:border-brand-orange">
                    {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                    {uploading ? 'Uploading...' : 'Upload a photo'}
                    <input type="file" accept="image/*" className="hidden" onChange={upload} disabled={uploading} />
                  </label>
                  {photos.map((p, i) => (
                    <span key={i} className="inline-flex items-center gap-1 rounded-lg bg-brand-mist px-2.5 py-1.5 text-[11px]">
                      {p.file_name.slice(0, 22)}
                      <button type="button" onClick={() => setPhotos((prev) => prev.filter((_, idx) => idx !== i))}><X className="h-3 w-3" /></button>
                    </span>
                  ))}
                </div>
                <p className="mt-1.5 text-[11px] text-brand-ink/40">Photos are stored privately and shared only with the assigned worker and GIG administrators.</p>
              </div>
            </div>
          </section>
        </div>

        <div className="space-y-4">
          <section className="rounded-xl border border-black/10 bg-white p-5">
            <p className="font-display text-[15px] font-extrabold">Budget</p>
            <div className="mt-3">
              <label className="text-[12px] font-medium text-brand-ink/60">Job budget (USD)</label>
              <input required type="number" min="1" value={form.budget} onChange={(e) => update('budget', e.target.value)} placeholder="300" className="mt-1 h-12 w-full rounded-lg border border-black/10 px-3 font-display text-lg font-bold outline-none focus:border-brand-orange" />
            </div>
            <div className="mt-3 space-y-1.5 rounded-lg bg-brand-mist/70 p-3 text-[11.5px]">
              <div className="flex justify-between"><span className="text-brand-ink/55">Job total</span><span className="font-semibold">{money(form.budget || 0)}</span></div>
              <div className="flex justify-between"><span className="text-brand-ink/55">GIG commission ({commissionRate}%)</span><span className="font-semibold text-brand-orange">{money(commission)}</span></div>
              <div className="flex justify-between border-t border-black/10 pt-1.5"><span className="text-brand-ink/55">Worker earnings</span><span className="font-semibold">{money((Number(form.budget) || 0) - commission)}</span></div>
            </div>
          </section>

          <section className="rounded-xl border border-black/10 bg-white p-5">
            <p className="font-display text-[15px] font-extrabold">Booking type</p>
            <div className="mt-3 space-y-2">
              {[
                ['post_job', 'Post to qualified workers', 'Workers apply, you choose'],
                ['find_worker', 'Find an available worker', 'Any verified worker can claim it'],
                ['direct', 'Direct booking', 'Assign one specific worker'],
              ].map(([value, label, copy]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => update('booking_mode', value)}
                  className={`w-full rounded-lg border p-3 text-left transition ${form.booking_mode === value ? 'border-brand-orange bg-orange-50/40' : 'border-black/10 hover:border-black/25'}`}
                >
                  <span className="block text-[12.5px] font-semibold">{label}</span>
                  <span className="mt-0.5 block text-[11px] text-brand-ink/50">{copy}</span>
                </button>
              ))}
            </div>
          </section>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-black/10 bg-white p-3">
            <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-0.5 h-4 w-4 accent-brand-orange" />
            <span className="text-[11.5px] leading-relaxed text-brand-ink/60">
              I reviewed the GIG service terms, the cancellation policy and the location-specific policies shown above, and I accept them for this booking.
            </span>
          </label>

          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}

          <button type="submit" disabled={saving || checking || !compliance?.allowed} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-orange px-6 py-3.5 text-[13px] font-semibold text-white disabled:opacity-60">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {worker ? 'Confirm booking request' : 'Post job'} <ArrowRight className="h-4 w-4" />
          </button>
          <p className="text-center text-[11px] leading-relaxed text-brand-ink/40">
            {compliance?.allowed
              ? "You'll review applicants or booking details before payment. Payment is handled securely at checkout."
              : 'Bookings open only in states and trades GIG has approved. GIG never books work in a state awaiting legal review.'}
          </p>
        </div>
      </form>
    </div>
  );
}