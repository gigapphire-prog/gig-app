import { useEffect, useState } from 'react';
import { Plus, Loader2, ShieldCheck } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import PageHead from '@/components/gig/PageHead';
import EmptyState from '@/components/gig/EmptyState';
import RegionForm from '@/components/automotive/RegionForm';
import RegionCard from '@/components/automotive/RegionCard';
import CredentialDialog from '@/components/automotive/CredentialDialog';

const toDraft = (region) => ({
  id: region.id,
  country: region.country || 'US',
  state_abbr: region.state_abbr || '',
  state_name: region.state_name || '',
  county: region.county || '',
  city: region.city || '',
  zip: region.zip || '',
  radius_miles: region.radius_miles || 25,
  service_mode: region.service_mode || 'both',
  shop_address: region.shop_address || '',
  services: region.services || [],
});

export default function AutomotiveCompliance() {
  const { user } = useAuth();
  const [evaluation, setEvaluation] = useState(null);
  const [draft, setDraft] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(null);
  const [requirement, setRequirement] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    if (!user) return;
    const rows = await base44.entities.WorkerProfile.filter({ user_id: user.id });
    const profile = (rows.items || [])[0];
    if (!profile) { setLoading(false); return; }
    const res = await base44.functions.invoke('autoComplianceOps', { action: 'evaluate' });
    const data = res.data || {};
    setEvaluation(data);
    setDraft((data.regions || []).map(toDraft));
    setLoading(false);
  };

  useEffect(() => { load(); }, [user]);

  const persist = async (regions) => {
    setSaving(true);
    setError('');
    try {
      const res = await base44.functions.invoke('autoComplianceOps', { action: 'save_regions', regions });
      if (res.data?.error) { setError(res.data.error); return false; }
      setEvaluation(res.data);
      setDraft((res.data.regions || []).map(toDraft));
      return true;
    } catch (e) {
      setError(e.response?.data?.error || 'Could not save your operating regions.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const saveRegion = async (region) => {
    const next = editing === 'new' ? [...draft, region] : draft.map((r, i) => (i === editing ? { ...region, id: r.id } : r));
    if (await persist(next)) {
      setEditing(null);
      setMessage('Region saved. Requirements were recalculated for this location.');
    }
  };

  const removeRegion = async (index) => {
    const next = draft.filter((_, i) => i !== index);
    if (await persist(next)) setMessage('Region removed and requirements recalculated.');
  };

  if (loading) {
    return <div className="flex h-64 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-brand-orange" /></div>;
  }

  const regions = evaluation?.regions || [];
  const eligible = evaluation?.eligible_total || 0;
  const total = evaluation?.service_total || 0;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHead
        eyebrow="Automotive licensing"
        title="Operating regions & licensing"
        subtitle="Add every city, county and state where you work and the services you perform there. GIG checks the licensing rules for each location and each service separately."
        actions={
          editing === null && (
            <button type="button" onClick={() => setEditing('new')} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-black px-3.5 text-[12px] font-semibold text-white">
              <Plus className="h-3.5 w-3.5" /> Add region
            </button>
          )
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-black/10 bg-white p-4">
          <p className="text-[11px] uppercase tracking-wide text-brand-ink/45">Regions</p>
          <p className="mt-1 font-display text-[22px] font-extrabold">{regions.length}</p>
        </div>
        <div className="rounded-xl border border-black/10 bg-white p-4">
          <p className="text-[11px] uppercase tracking-wide text-brand-ink/45">Services cleared</p>
          <p className="mt-1 font-display text-[22px] font-extrabold">{eligible} <span className="text-[13px] font-semibold text-brand-ink/40">of {total}</span></p>
        </div>
        <div className="rounded-xl border border-black/10 bg-white p-4">
          <p className="text-[11px] uppercase tracking-wide text-brand-ink/45">Verified rules</p>
          <p className="mt-1 font-display text-[22px] font-extrabold">{evaluation?.rule_count || 0}</p>
        </div>
      </div>

      {message && <p className="mb-3 rounded-lg bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">{message}</p>}
      {error && <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-[12px] text-red-700">{error}</p>}

      <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-[11.5px] leading-relaxed text-amber-800">
        <ShieldCheck className="mr-1 inline h-3.5 w-3.5" />
        A service is only bookable when every requirement for its location is legally verified and your credential is approved. If GIG has no verified rule for a location, that service is flagged for review rather than treated as approved.
      </div>

      <div className="space-y-4">
        {editing === 'new' && (
          <RegionForm value={null} saving={saving} onSave={saveRegion} onCancel={() => setEditing(null)} />
        )}

        {editing !== 'new' && editing !== null && draft[editing] && (
          <RegionForm value={draft[editing]} saving={saving} onSave={saveRegion} onCancel={() => setEditing(null)} />
        )}

        {regions.length === 0 && editing === null && (
          <EmptyState
            icon={ShieldCheck}
            title="No operating regions yet"
            description="Add the first location where you perform automotive work. GIG will work out the licensing requirements for that city and state."
            action={<button type="button" onClick={() => setEditing('new')} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-black px-3.5 text-[12px] font-semibold text-white"><Plus className="h-3.5 w-3.5" /> Add region</button>}
          />
        )}

        {editing === null && regions.map((region, index) => (
          <RegionCard
            key={region.id || index}
            region={region}
            onEdit={() => setEditing(index)}
            onRemove={() => removeRegion(index)}
            onUpload={setRequirement}
          />
        ))}
      </div>

      {requirement && (
        <CredentialDialog
          requirement={requirement}
          onClose={() => setRequirement(null)}
          onSaved={async () => {
            setRequirement(null);
            await load();
            setMessage('Credential submitted. It stays pending until an administrator approves it.');
          }}
        />
      )}
    </div>
  );
}