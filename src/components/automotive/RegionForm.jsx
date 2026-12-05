import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import StateSelect from '@/components/gig/StateSelect';
import { AUTO_SERVICES } from '@/lib/automotive';
import { stateName } from '@/lib/states';

const BLANK = {
  country: 'US',
  state_abbr: '',
  state_name: '',
  county: '',
  city: '',
  zip: '',
  radius_miles: 25,
  service_mode: 'both',
  shop_address: '',
  services: [],
};

export default function RegionForm({ value, onSave, onCancel, saving }) {
  const [form, setForm] = useState({ ...BLANK, ...(value || {}) });
  const update = (key, next) => setForm((f) => ({ ...f, [key]: next }));
  const toggleService = (slug) =>
    update('services', form.services.includes(slug) ? form.services.filter((s) => s !== slug) : [...form.services, slug]);

  const submit = (e) => {
    e.preventDefault();
    if (!form.state_abbr) return;
    onSave({ ...form, state_name: form.state_name || stateName(form.state_abbr) });
  };

  return (
    <form onSubmit={submit} className="rounded-xl border border-brand-orange/40 bg-white p-4 shadow-sm">
      <p className="font-display text-[14px] font-extrabold">Operating region</p>
      <p className="mt-1 text-[11.5px] text-brand-ink/55">GIG checks licensing for each region and each service separately.</p>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <label className="text-[11.5px] font-medium text-brand-ink/60">Country</label>
          <select value={form.country} onChange={(e) => update('country', e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-black/10 bg-white px-3 text-[12.5px] outline-none focus:border-brand-orange">
            <option value="US">United States</option>
          </select>
        </div>
        <div>
          <label className="text-[11.5px] font-medium text-brand-ink/60">State</label>
          <div className="mt-1">
            <StateSelect value={form.state_abbr} onChange={(v) => setForm((f) => ({ ...f, state_abbr: v, state_name: stateName(v) }))} />
          </div>
        </div>
        <div>
          <label className="text-[11.5px] font-medium text-brand-ink/60">County</label>
          <input value={form.county} onChange={(e) => update('county', e.target.value)} placeholder="e.g. Maricopa" className="mt-1 h-10 w-full rounded-lg border border-black/10 px-3 text-[12.5px] outline-none focus:border-brand-orange" />
        </div>
        <div>
          <label className="text-[11.5px] font-medium text-brand-ink/60">City</label>
          <input value={form.city} onChange={(e) => update('city', e.target.value)} placeholder="e.g. Phoenix" className="mt-1 h-10 w-full rounded-lg border border-black/10 px-3 text-[12.5px] outline-none focus:border-brand-orange" />
        </div>
        <div>
          <label className="text-[11.5px] font-medium text-brand-ink/60">ZIP code</label>
          <input value={form.zip} onChange={(e) => update('zip', e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-black/10 px-3 text-[12.5px] outline-none focus:border-brand-orange" />
        </div>
        <div>
          <label className="text-[11.5px] font-medium text-brand-ink/60">Operating radius (miles)</label>
          <input type="number" min="1" value={form.radius_miles} onChange={(e) => update('radius_miles', e.target.value)} className="mt-1 h-10 w-full rounded-lg border border-black/10 px-3 text-[12.5px] outline-none focus:border-brand-orange" />
        </div>
      </div>

      <div className="mt-3">
        <label className="text-[11.5px] font-medium text-brand-ink/60">How do you operate here?</label>
        <div className="mt-1.5 grid grid-cols-3 gap-2">
          {[
            { key: 'mobile', label: 'Mobile mechanic' },
            { key: 'shop', label: 'Fixed repair shop' },
            { key: 'both', label: 'Both' },
          ].map((m) => (
            <button key={m.key} type="button" onClick={() => update('service_mode', m.key)} className={`rounded-lg border px-2 py-2 text-[11.5px] font-semibold transition ${form.service_mode === m.key ? 'border-brand-orange bg-orange-50 text-brand-orange' : 'border-black/10 text-brand-ink/60 hover:border-black/25'}`}>
              {m.label}
            </button>
          ))}
        </div>
        {form.service_mode !== 'mobile' && (
          <input value={form.shop_address} onChange={(e) => update('shop_address', e.target.value)} placeholder="Shop address" className="mt-2 h-10 w-full rounded-lg border border-black/10 px-3 text-[12.5px] outline-none focus:border-brand-orange" />
        )}
      </div>

      <div className="mt-3">
        <label className="text-[11.5px] font-medium text-brand-ink/60">Services you provide here</label>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {AUTO_SERVICES.map((s) => (
            <button key={s.slug} type="button" onClick={() => toggleService(s.slug)} className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${form.services.includes(s.slug) ? 'border-brand-orange bg-brand-orange text-white' : 'border-black/15 text-brand-ink/70 hover:border-black/30'}`}>
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <button type="submit" disabled={saving || !form.state_abbr} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-black px-3.5 text-[12px] font-semibold text-white disabled:opacity-40">
          {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Save region
        </button>
        <button type="button" onClick={onCancel} className="h-9 rounded-lg border border-black/10 px-3.5 text-[12px] font-semibold text-brand-ink/60">Cancel</button>
      </div>
    </form>
  );
}