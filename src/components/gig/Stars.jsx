import { Star } from 'lucide-react';

export default function Stars({ value = 0, onChange, size = 14, showValue = false, count }) {
  const rating = Number(value) || 0;
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = rating >= n - 0.25;
        if (onChange) {
          return (
            <button key={n} type="button" onClick={() => onChange(n)} className="p-0.5" aria-label={`${n} star`}>
              <Star className={`h-${size === 14 ? 4 : 5} w-${size === 14 ? 4 : 5}`} style={{ width: size + 4, height: size + 4 }} fill={filled ? '#FF6B00' : 'none'} stroke={filled ? '#FF6B00' : '#C9C9C9'} strokeWidth={1.8} />
            </button>
          );
        }
        return (
          <Star key={n} style={{ width: size, height: size }} fill={filled ? '#FF6B00' : 'none'} stroke={filled ? '#FF6B00' : '#CFCFCF'} strokeWidth={1.8} />
        );
      })}
      {showValue && <span className="ml-1 text-[12px] font-semibold text-brand-ink/70">{rating ? rating.toFixed(1) : 'New'}{count !== undefined && count > 0 ? ` (${count})` : ''}</span>}
    </span>
  );
}