import { Link, useLocation } from 'react-router-dom';
import { Sparkles } from 'lucide-react';

export default function GigMatchLauncher() {
  const { pathname } = useLocation();
  if (pathname === '/assistant') return null;

  return (
    <Link
      to="/assistant"
      aria-label="Open GIG Match"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-brand-black px-4 py-3.5 text-[12.5px] font-semibold text-white shadow-[0_18px_40px_-16px_rgba(0,0,0,0.6)] transition hover:bg-brand-ink sm:px-5"
    >
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-orange">
        <Sparkles className="h-3.5 w-3.5 text-white" />
      </span>
      GIG Match
    </Link>
  );
}