import { US_STATES } from '@/lib/states';

export default function StateSelect({ value, onChange, className = '', placeholder = 'Select a state', id }) {
  return (
    <select
      id={id}
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      className={`h-11 w-full rounded-lg border border-black/10 bg-white px-3 text-[13px] outline-none focus:border-brand-orange ${className}`}
    >
      <option value="">{placeholder}</option>
      {US_STATES.map((s) => (
        <option key={s.abbr} value={s.abbr}>{s.name}</option>
      ))}
    </select>
  );
}