import { ShieldCheck, ShieldAlert, Loader2, MapPin } from 'lucide-react';
import { statusText, statusTone } from '@/lib/states';

export default function CompliancePanel({ compliance, loading }) {
  if (loading) {
    return (
      <div className="mt-3 flex items-center gap-2 rounded-lg bg-brand-mist px-3 py-2.5 text-[11.5px] text-brand-ink/55">
        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Checking licensing and insurance rules…
      </div>
    );
  }
  if (!compliance) return null;

  const allowed = compliance.allowed;
  const req = compliance.requirements || {};

  return (
    <div className={`mt-3 rounded-lg border px-3 py-3 ${allowed ? 'border-emerald-200 bg-emerald-50/60' : 'border-amber-200 bg-amber-50/70'}`}>
      <div className="flex items-start gap-2">
        {allowed ? <ShieldCheck className="mt-0.5 h-4 w-4 text-emerald-600" /> : <ShieldAlert className="mt-0.5 h-4 w-4 text-amber-600" />}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="flex items-center gap-1 text-[12px] font-semibold">
              <MapPin className="h-3 w-3" /> {compliance.state_name || 'Location'}
            </p>
            <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusTone(compliance.status)}`}>
              {statusText(compliance.status)}
            </span>
          </div>
          <p className="mt-1 text-[11.5px] leading-relaxed text-brand-ink/65">{compliance.reason}</p>
          {allowed && (req.license || req.certification || req.insurance) && (
            <ul className="mt-1.5 space-y-0.5 text-[11px] text-brand-ink/60">
              {req.license && <li>• License required: {req.license_name || 'state contractor license'}</li>}
              {req.certification && <li>• Certification required: {req.certification_name || 'trade certification'}</li>}
              {req.insurance && <li>• Insurance required: {req.insurance_minimum || 'certificate of insurance'}</li>}
              {req.local_requirements && <li>• Local: {req.local_requirements}</li>}
              {req.credential_types?.length ? <li>• Documents a worker must hold: {req.credential_types.join(', ')}</li> : null}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}