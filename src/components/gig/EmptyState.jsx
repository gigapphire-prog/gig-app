export default function EmptyState({ icon: Icon, title, description, action, compact = false }) {
  return (
    <div className={`flex flex-col items-center justify-center rounded-xl border border-dashed border-black/15 bg-white text-center ${compact ? 'px-5 py-8' : 'px-6 py-14'}`}>
      {Icon && (
        <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-mist">
          <Icon className="h-5 w-5 text-brand-ink/40" />
        </span>
      )}
      <p className="text-[14px] font-semibold text-brand-black">{title}</p>
      {description && <p className="mt-1 max-w-[380px] text-[12.5px] leading-relaxed text-brand-ink/50">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}