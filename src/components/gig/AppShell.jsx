import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu, X, LayoutDashboard, PlusSquare, Search, ClipboardList, Wallet, MessageSquare,
  User, Briefcase, CalendarCheck, FileCheck2, CalendarDays, BadgeCheck, Users, ShieldCheck,
  CreditCard, AlertTriangle, Tags, Settings, LogOut, Bell, MapPin, Activity, Crown, Star, Car, Sparkles, Trophy,
} from 'lucide-react';
import Logo from './Logo';
import TrialBanner from '@/components/subscription/TrialBanner';
import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import { motion, AnimatePresence } from 'framer-motion';

const CUSTOMER = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'GIG Match', to: '/assistant', icon: Sparkles },
  { label: 'Post a Job', to: '/post-job', icon: PlusSquare },
  { label: 'Marketplace', to: '/marketplace', icon: Search },
  { label: 'Book a Service', to: '/book', icon: CalendarDays },
  { label: 'My Jobs', to: '/my-jobs', icon: ClipboardList },
  { label: 'Messages', to: '/messages', icon: MessageSquare },
  { label: 'Payments', to: '/payments', icon: Wallet },
  { label: 'Report a Problem', to: '/report', icon: AlertTriangle },
  { label: 'Agreements', to: '/agreements', icon: FileCheck2 },
  { label: 'Membership', to: '/subscription', icon: Crown },
  { label: 'Account', to: '/account', icon: User },
];

const WORKER = [
  { label: 'Dashboard', to: '/worker', icon: LayoutDashboard },
  { label: 'GIG Match', to: '/assistant', icon: Sparkles },
  { label: 'Available Jobs', to: '/available-jobs', icon: Search },
  { label: 'My Bookings', to: '/my-jobs', icon: ClipboardList },
  { label: 'Applications', to: '/applications', icon: FileCheck2 },
  { label: 'Availability', to: '/availability', icon: CalendarDays },
  { label: 'My Calendar', to: '/schedule', icon: CalendarCheck },
  { label: 'Earnings', to: '/earnings', icon: Wallet },
  { label: 'Milestones', to: '/milestones', icon: Trophy },
  { label: 'Verification', to: '/verification', icon: ShieldCheck },
  { label: 'Automotive Licensing', to: '/automotive-compliance', icon: Car },
  { label: 'Reliability', to: '/reliability', icon: Activity },
  { label: 'Report a Problem', to: '/report', icon: AlertTriangle },
  { label: 'Agreements', to: '/agreements', icon: FileCheck2 },
  { label: 'Messages', to: '/messages', icon: MessageSquare },
  { label: 'Worker Profile', to: '/worker-profile', icon: Briefcase },
  { label: 'Membership', to: '/subscription', icon: Crown },
  { label: 'Account', to: '/account', icon: User },
];

const ADMIN = [
  { label: 'Overview', to: '/admin', icon: LayoutDashboard },
  { label: 'Users', to: '/admin/users', icon: Users },
  { label: 'Verification', to: '/admin/verifications', icon: BadgeCheck },
  { label: 'Reliability', to: '/admin/reliability', icon: Activity },
  { label: 'Jobs', to: '/admin/jobs', icon: ClipboardList },
  { label: 'Payments', to: '/admin/payments', icon: CreditCard },
  { label: 'Disputes', to: '/admin/disputes', icon: AlertTriangle },
  { label: 'Reviews & Reports', to: '/admin/reviews', icon: Star },
  { label: 'States & Compliance', to: '/admin/states', icon: MapPin },
  { label: 'Compliance Monitor', to: '/admin/compliance', icon: Activity },
  { label: 'Trades & Areas', to: '/admin/trades', icon: Tags },
  { label: 'Auto Licensing Rules', to: '/admin/auto-rules', icon: Car },
  { label: 'Agreements', to: '/admin/agreements', icon: FileCheck2 },
  { label: 'Subscriptions', to: '/admin/subscriptions', icon: CreditCard },
  { label: 'Settings', to: '/admin/settings', icon: Settings },
  { label: 'Messages', to: '/messages', icon: MessageSquare },
];

export default function AppShell({ children }) {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [showBell, setShowBell] = useState(false);

  const isAdmin = user?.role === 'admin';
  const nav = isAdmin ? ADMIN : user?.account_type === 'worker' ? WORKER : CUSTOMER;
  const label = isAdmin ? 'Administrator' : user?.account_type === 'worker' ? 'Worker' : 'Customer';

  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    base44.entities.Notification.filter({ user_id: user.id }, { sort: '-created_date', limit: 12 })
      .then((page) => { if (active) setNotifications(page.items || []); })
      .catch(() => {});
    return () => { active = false; };
  }, [user?.id, pathname]);

  useEffect(() => { setOpen(false); setShowBell(false); }, [pathname]);

  const unread = notifications.filter((n) => !n.read).length;

  const markAllRead = async () => {
    const ids = notifications.filter((n) => !n.read).map((n) => n.id);
    if (!ids.length) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    await Promise.all(ids.map((id) => base44.entities.Notification.update(id, { read: true }).catch(() => {})));
  };

  const sidebar = (
    <div className="flex h-full flex-col bg-brand-black text-white">
      <div className="flex h-[72px] items-center justify-between px-5">
        <Logo dark />
        <button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu">
          <X className="h-5 w-5 text-white/70" />
        </button>
      </div>
      <div className="mx-4 mb-5 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-3">
        <p className="truncate text-[13px] font-semibold">{user?.full_name || 'GIG member'}</p>
        <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-brand-orange">
          <span className="h-1.5 w-1.5 rounded-full bg-brand-orange" /> {label}
        </p>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
        {nav.map((item) => {
          const active = pathname === item.to;
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`group flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium transition ${
                active ? 'bg-brand-orange text-white' : 'text-white/60 hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" strokeWidth={1.9} />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-white/10 p-3">
        <Link to="/" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium text-white/60 transition hover:bg-white/[0.06] hover:text-white">
          <Search className="h-4 w-4" /> Public site
        </Link>
        <button
          onClick={() => logout(true)}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium text-white/60 transition hover:bg-white/[0.06] hover:text-white"
        >
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-brand-mist">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] lg:block">{sidebar}</aside>
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setOpen(false)}
            />
            <motion.aside
              initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="fixed inset-y-0 left-0 z-50 w-[268px] lg:hidden"
            >
              {sidebar}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-30 flex h-[64px] items-center justify-between gap-3 border-b border-black/10 bg-white/90 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <button className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </button>
            <p className="hidden text-[13px] font-medium text-brand-ink/50 sm:block">
              {label} workspace
            </p>
            <TrialBanner />
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                onClick={() => setShowBell((v) => !v)}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white transition hover:bg-brand-mist"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unread > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-orange px-1 text-[10px] font-bold text-white">
                    {unread}
                  </span>
                )}
              </button>
              {showBell && (
                <div className="absolute right-0 top-12 w-[320px] overflow-hidden rounded-xl border border-black/10 bg-white shadow-xl">
                  <div className="flex items-center justify-between border-b border-black/5 px-4 py-3">
                    <p className="text-[13px] font-semibold">Notifications</p>
                    <button onClick={markAllRead} className="text-[11px] font-semibold uppercase tracking-wide text-brand-orange">Mark read</button>
                  </div>
                  <div className="max-h-[340px] overflow-y-auto">
                    {notifications.length === 0 && (
                      <p className="px-4 py-8 text-center text-[12.5px] text-brand-ink/50">You're all caught up.</p>
                    )}
                    {notifications.map((n) => (
                      <div key={n.id} className={`border-b border-black/5 px-4 py-3 ${n.read ? '' : 'bg-orange-50/50'}`}>
                        <p className="text-[12.5px] font-semibold text-brand-ink">{n.title}</p>
                        <p className="mt-0.5 text-[12px] leading-relaxed text-brand-ink/60">{n.body}</p>
                        {n.link && <Link to={n.link} className="mt-1 inline-block text-[11.5px] font-semibold text-brand-orange">View</Link>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <button
              onClick={() => navigate('/account')}
              className="flex h-9 items-center gap-2 rounded-full border border-black/10 bg-white pl-1 pr-3 text-[12.5px] font-semibold"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-black text-[11px] font-bold text-white">
                {(user?.full_name || 'G').slice(0, 1).toUpperCase()}
              </span>
              <span className="hidden max-w-[110px] truncate sm:block">{user?.full_name || 'Account'}</span>
            </button>
          </div>
        </header>
        <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}