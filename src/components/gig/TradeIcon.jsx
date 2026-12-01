import { Wind, Droplets, Home, Layers, Zap, Car, HardHat, Wrench } from 'lucide-react';

const MAP = {
  hvac: { Icon: Wind, label: 'HVAC', tint: 'text-sky-600 bg-sky-50' },
  plumbing: { Icon: Droplets, label: 'Plumbing', tint: 'text-blue-600 bg-blue-50' },
  roofing: { Icon: Home, label: 'Roofing', tint: 'text-amber-700 bg-amber-50' },
  drywall: { Icon: Layers, label: 'Drywall', tint: 'text-stone-700 bg-stone-100' },
  electrical: { Icon: Zap, label: 'Electrical', tint: 'text-yellow-600 bg-yellow-50' },
  automotive: { Icon: Car, label: 'Automotive', tint: 'text-slate-700 bg-slate-100' },
  'general-labor': { Icon: HardHat, label: 'General Labor', tint: 'text-orange-700 bg-orange-50' },
};

export function tradeKey(name = '') {
  const n = String(name).toLowerCase();
  if (n.includes('hvac')) return 'hvac';
  if (n.includes('plumb')) return 'plumbing';
  if (n.includes('roof')) return 'roofing';
  if (n.includes('drywall')) return 'drywall';
  if (n.includes('elect')) return 'electrical';
  if (n.includes('auto')) return 'automotive';
  if (n.includes('labor')) return 'general-labor';
  return 'general-labor';
}

export default function TradeIcon({ trade, size = 'md', className = '' }) {
  const entry = MAP[tradeKey(trade)] || MAP['general-labor'];
  const { Icon } = entry;
  const box = size === 'lg' ? 'h-14 w-14 rounded-2xl' : size === 'sm' ? 'h-9 w-9 rounded-lg' : 'h-11 w-11 rounded-xl';
  const icon = size === 'lg' ? 'h-6 w-6' : size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';
  return (
    <span className={`inline-flex items-center justify-center ${box} ${entry.tint} ${className}`}>
      <Icon className={icon} strokeWidth={1.9} />
    </span>
  );
}

export function FallbackTradeIcon({ className = '' }) {
  return <Wrench className={className} />;
}