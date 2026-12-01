import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';

const NAV = [
  { label: 'Browse Trades', to: '/trades' },
  { label: 'How It Works', to: '/how-it-works' },
  { label: 'For Workers', to: '/become-a-worker' },
  { label: 'Contact', to: '/contact' },
];

export default function MarketingShell({ children }) {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  const { pathname } = useLocation();

  const dashboardPath = user?.role === 'admin' ? '/admin' : user?.account_type === 'worker' ? '/worker' : '/dashboard';

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <header className="sticky top-0 z-40 border-b border-black/10 bg-white/90 backdrop-blur-xl">
        <div className="container-gig flex h-[72px] items-center justify-between gap-6">
          <div className="flex items-center gap-10">
            <Logo />
            <nav className="hidden items-center gap-7 lg:flex">
              {NAV.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`text-[13.5px] font-medium transition-colors ${
                    pathname === item.to ? 'text-brand-orange' : 'text-brand-ink/70 hover:text-brand-black'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-1.5 rounded-full bg-brand-black px-5 py-2.5 text-[13px] font-semibold text-white transition hover:bg-brand-ink"
              >
                Dashboard <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <button
                  onClick={() => base44.auth.redirectToLogin(window.location.href)}
                  className="rounded-full px-4 py-2.5 text-[13px] font-semibold text-brand-ink transition hover:bg-brand-mist"
                >
                  Sign in
                </button>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-full bg-brand-orange px-5 py-2.5 text-[13px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(255,107,0,0.9)] transition hover:brightness-95"
                >
                  Get started <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </>
            )}
          </div>
          <button
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-black/10 md:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {open && (
          <div className="border-t border-black/10 bg-white px-5 pb-6 pt-3 md:hidden">
            <nav className="flex flex-col">
              {NAV.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setOpen(false)}
                  className="border-b border-black/5 py-3 text-sm font-medium text-brand-ink"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <div className="mt-5 flex gap-3">
              {user ? (
                <Link to={dashboardPath} onClick={() => setOpen(false)} className="flex-1 rounded-full bg-brand-black px-5 py-3 text-center text-sm font-semibold text-white">
                  Go to dashboard
                </Link>
              ) : (
                <>
                  <button
                    onClick={() => base44.auth.redirectToLogin(window.location.href)}
                    className="flex-1 rounded-full border border-black/15 px-5 py-3 text-sm font-semibold text-brand-ink"
                  >
                    Sign in
                  </button>
                  <Link to="/register" onClick={() => setOpen(false)} className="flex-1 rounded-full bg-brand-orange px-5 py-3 text-center text-sm font-semibold text-white">
                    Get started
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-brand-black text-white">
        <div className="container-gig py-14">
          <div className="grid gap-10 md:grid-cols-4">
            <div>
              <Logo dark />
              <p className="mt-4 max-w-[240px] text-[13px] leading-relaxed text-white/55">
                Skilled labor, on demand. Connecting Arizona's trades professionals with the people who need them.
              </p>
              <p className="mt-5 font-display text-sm font-extrabold tracking-tight text-brand-orange">
                WORK TODAY. GET PAID TODAY.
              </p>
            </div>
            <div>
              <p className="eyebrow text-white/40">Marketplace</p>
              <ul className="mt-4 space-y-2.5 text-[13px] text-white/70">
                <li><Link to="/trades" className="hover:text-white">Browse trades</Link></li>
                <li><Link to="/marketplace" className="hover:text-white">Find a professional</Link></li>
                <li><Link to="/post-job" className="hover:text-white">Post a job</Link></li>
                <li><Link to="/how-it-works" className="hover:text-white">How GIG works</Link></li>
              </ul>
            </div>
            <div>
              <p className="eyebrow text-white/40">For workers</p>
              <ul className="mt-4 space-y-2.5 text-[13px] text-white/70">
                <li><Link to="/become-a-worker" className="hover:text-white">Become a worker</Link></li>
                <li><Link to="/register" className="hover:text-white">Create an account</Link></li>
                <li><Link to="/verification" className="hover:text-white">Verification center</Link></li>
                <li><Link to="/earnings" className="hover:text-white">Earnings & payouts</Link></li>
              </ul>
            </div>
            <div>
              <p className="eyebrow text-white/40">Company</p>
              <ul className="mt-4 space-y-2.5 text-[13px] text-white/70">
                <li><Link to="/how-it-works" className="hover:text-white">About GIG</Link></li>
                <li><Link to="/contact" className="hover:text-white">Contact</Link></li>
                <li><Link to="/terms" className="hover:text-white">Terms of Service</Link></li>
                <li><Link to="/privacy" className="hover:text-white">Privacy Policy</Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-[12px] text-white/40 sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} GIG. Arizona marketplace. All rights reserved.</p>
            <p>Phoenix · Glendale · Avondale · Goodyear · Buckeye · Tempe · Mesa · Scottsdale · Chandler · Gilbert</p>
          </div>
        </div>
      </footer>
    </div>
  );
}