export default function PageHead({ title, subtitle, actions, eyebrow }) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        {eyebrow && <p className="eyebrow mb-2 text-brand-orange">{eyebrow}</p>}
        <h1 className="font-display text-[26px] font-extrabold leading-tight text-brand-black sm:text-[30px]">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-[640px] text-[13px] leading-relaxed text-brand-ink/55">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}