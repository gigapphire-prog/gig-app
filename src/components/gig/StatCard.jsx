export default function StatCard({ label, value, hint, icon: Icon, accent = false }) {
  return (
    <div className={`rounded-xl border p-4 ${accent ? 'border-brand-black bg-brand-black text-white' : 'border-black/10 bg-white'}`}>
      <div className="flex items-start justify-between gap-3">
        <p className={`text-[11px] font-semibold uppercase tracking-wider ${accent ? 'text-white/50' : 'text-brand-ink/45'}`}>{label}</p>
        {Icon && <Icon className={`h-4 w-4 ${accent ? 'text-brand-orange' : 'text-brand-ink/30'}`} />}
      </div>
      <p className={`mt-2 font-display text-[24px] font-extrabold leading-none ${accent ? 'text-white' : 'text-brand-black'}`}>{value}</p>
      {hint && <p className={`mt-1.5 text-[11.5px] ${accent ? 'text-white/45' : 'text-brand-ink/45'}`}>{hint}</p>}
    </div>
  );
}