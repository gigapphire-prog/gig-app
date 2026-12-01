import { Link } from 'react-router-dom';

export default function Logo({ dark = false, compact = false }) {
  return (
    <Link to="/" className="inline-flex items-center gap-2.5 group">
      <span className="relative inline-flex h-9 w-9 items-center justify-center rounded-[10px] bg-brand-orange shadow-[0_6px_18px_-6px_rgba(255,107,0,0.8)]">
        <span className="font-display text-[15px] font-black leading-none text-white">G</span>
        <span className="absolute -bottom-1 left-1/2 h-1 w-4 -translate-x-1/2 rounded-full bg-brand-orange/50 blur-[3px]" />
      </span>
      {!compact && (
        <span className={`font-display text-[22px] font-black tracking-[-0.04em] ${dark ? 'text-white' : 'text-brand-black'}`}>
          GIG<span className="text-brand-orange">.</span>
        </span>
      )}
    </Link>
  );
}