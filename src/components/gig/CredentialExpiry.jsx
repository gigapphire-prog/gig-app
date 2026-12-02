import { daysUntil } from '@/lib/states';

export default function CredentialExpiry({ date }) {
  if (!date) return null;
  const days = daysUntil(date);
  if (days === null) return null;
  const tone = days < 0
    ? 'border-red-200 bg-red-50 text-red-700'
    : days <= 30
      ? 'border-amber-200 bg-amber-50 text-amber-700'
      : 'border-black/10 bg-brand-mist text-brand-ink/50';
  const label = days < 0 ? 'Expired' : days <= 90 ? `${days}d left` : 'Current';
  return <span className={`rounded-full border px-2 py-0.5 text-[9.5px] font-semibold ${tone}`}>{label}</span>;
}