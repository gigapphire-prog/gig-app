import { useState } from 'react';
import { FileText, Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';

export default function PrivateFiles({ uris = [], label = 'Attachments', emptyText = 'No files attached.' }) {
  const [opening, setOpening] = useState(null);

  const open = async (uri) => {
    setOpening(uri);
    try {
      const res = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: uri, expires_in: 600 });
      window.open(res.signed_url, '_blank', 'noopener');
    } finally {
      setOpening(null);
    }
  };

  if (!uris.length) return <p className="text-[12px] text-brand-ink/40">{emptyText}</p>;

  return (
    <div>
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-brand-ink/40">{label}</p>
      <div className="flex flex-wrap gap-2">
        {uris.map((uri, i) => (
          <button
            key={`${uri}-${i}`}
            onClick={() => open(uri)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-black/10 bg-white px-3 py-1.5 text-[11.5px] font-medium text-brand-ink/70 hover:border-brand-orange hover:text-brand-orange"
          >
            {opening === uri ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileText className="h-3.5 w-3.5" />}
            File {i + 1}
          </button>
        ))}
      </div>
    </div>
  );
}