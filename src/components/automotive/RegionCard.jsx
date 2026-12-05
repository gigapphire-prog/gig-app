import { MapPin, Pencil, Trash2, ExternalLink, Upload } from 'lucide-react';
import { SERVICE_STATUS, REQUIREMENT_STATE, TONE_CLASS } from '@/lib/automotive';

function Tone({ tone, children }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${TONE_CLASS[tone] || TONE_CLASS.gray}`}>
      {children}
    </span>
  );
}

export default function RegionCard({ region, onEdit, onRemove, onUpload }) {
  const services = region.services || [];
  return (
    <div className="rounded-xl border border-black/10 bg-white">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-black/5 p-4">
        <div>
          <p className="flex items-center gap-1.5 font-display text-[14px] font-extrabold">
            <MapPin className="h-4 w-4 text-brand-orange" />
            {region.city ? `${region.city}, ` : ''}{region.state_name || region.state_abbr}
          </p>
          <p className="mt-1 text-[11.5px] text-brand-ink/55">
            {region.county ? `${region.county} County · ` : ''}{region.service_mode === 'mobile' ? 'Mobile mechanic' : region.service_mode === 'shop' ? 'Fixed shop' : 'Mobile + shop'} · {region.radius_miles || 25} mi radius
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={onEdit} className="inline-flex h-8 items-center gap-1 rounded-lg border border-black/10 px-2.5 text-[11.5px] font-semibold text-brand-ink/70"><Pencil className="h-3.5 w-3.5" /> Edit</button>
          <button type="button" onClick={onRemove} className="inline-flex h-8 items-center rounded-lg border border-black/10 px-2 text-brand-ink/50"><Trash2 className="h-3.5 w-3.5" /></button>
        </div>
      </div>

      <div className="divide-y divide-black/5">
        {services.length === 0 && (
          <p className="p-4 text-[12px] text-brand-ink/55">No services selected for this region yet.</p>
        )}
        {services.map((service) => {
          const status = SERVICE_STATUS[service.status] || SERVICE_STATUS.additional_verification_required;
          return (
            <div key={service.service} className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[12.5px] font-semibold">{service.service_label}</p>
                <Tone tone={status.tone}>{status.label}</Tone>
              </div>
              <p className="mt-1 text-[11.5px] leading-relaxed text-brand-ink/55">{service.reason}</p>

              {(service.requirements || []).length > 0 && (
                <div className="mt-2.5 space-y-2">
                  {service.requirements.map((req) => {
                    const state = REQUIREMENT_STATE[req.state] || REQUIREMENT_STATE.missing;
                    return (
                      <div key={`${req.rule_id}-${service.service}`} className="rounded-lg border border-black/10 bg-brand-mist/40 p-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-[12px] font-semibold">{req.credential_name}</p>
                            <p className="mt-0.5 text-[11px] text-brand-ink/55">{req.requirement_label}{req.agency ? ` · ${req.agency}` : ''}</p>
                          </div>
                          <Tone tone={state.tone}>{state.label}</Tone>
                        </div>
                        {req.reason && <p className="mt-1.5 text-[11px] leading-relaxed text-brand-ink/60">{req.reason}</p>}
                        {req.documents && <p className="mt-1 text-[11px] text-brand-ink/55"><span className="font-semibold">Documents:</span> {req.documents}</p>}
                        {req.expiration_required && <p className="mt-0.5 text-[11px] text-brand-ink/55">Expiration date required{req.credential_expiration ? ` · on file until ${req.credential_expiration}` : ''}</p>}
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          {req.application_url && (
                            <a href={req.application_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-orange">Apply <ExternalLink className="h-3 w-3" /></a>
                          )}
                          {req.verification_url && (
                            <a href={req.verification_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-ink/60">Verify <ExternalLink className="h-3 w-3" /></a>
                          )}
                          {req.state !== 'met' && (
                            <button
                              type="button"
                              onClick={() => onUpload({ rule_id: req.rule_id, service: service.service, label: req.credential_name, requirement_type: req.requirement_type, expiration_required: req.expiration_required })}
                              className="inline-flex h-7 items-center gap-1 rounded-lg bg-brand-black px-2.5 text-[11px] font-semibold text-white"
                            >
                              <Upload className="h-3 w-3" /> Upload credential
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}