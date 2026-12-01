import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { US_STATES } from '@/lib/states';

export default function StateMultiSelect({ value = [], onChange }) {
  const [pick, setPick] = useState('');
  const selected = value.map((s) => String(s).toUpperCase());

  const add = () => {
    if (!pick || selected.includes(pick)) return;
    onChange([...selected, pick]);
    setPick('');
  };

  return (
    <div>
      <div className="flex gap-2">
        <select
          value={pick}
          onChange={(e) => setPick(e.target.value)}
          className="h-11 flex-1 rounded-lg border border-black/10 bg-white px-3 text-[13px] outline-none focus:border-brand-orange"
        >
          <option value="">Add a state you operate in</option>
          {US_STATES.filter((s) => !selected.includes(s.abbr)).map((s) => (
            <option key={s.abbr} value={s.abbr}>{s.name}</option>
          ))}
        </select>
        <button type="button" onClick={add} className="rounded-lg bg-brand-black px-3 text-white"><Plus className="h-4 w-4" /></button>
      </div>
      {selected.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {selected.map((abbr) => (
            <span key={abbr} className="inline-flex items-center gap-1 rounded-full border border-black/10 bg-brand-mist px-2.5 py-1 text-[11.5px] font-semibold">
              {US_STATES.find((s) => s.abbr === abbr)?.name || abbr}
              <button type="button" onClick={() => onChange(selected.filter((s) => s !== abbr))}><X className="h-3 w-3 text-brand-ink/40" /></button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}