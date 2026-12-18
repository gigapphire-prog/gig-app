import { Outlet, useLocation } from 'react-router-dom';
import MarketingShell from '@/components/gig/MarketingShell';
import AppShell from '@/components/gig/AppShell';
import GigMatchLauncher from '@/components/gig/GigMatchLauncher';

const APP_PREFIXES = [
  '/dashboard', '/post-job', '/marketplace', '/jobs', '/my-jobs', '/messages', '/payments',
  '/account', '/worker', '/available-jobs', '/applications', '/availability', '/earnings', '/assistant', '/milestones',
  '/verification', '/admin', '/worker-profile', '/onboarding', '/booking',
  '/reliability', '/report', '/agreements', '/subscription', '/book', '/schedule', '/automotive-compliance',
];

export default function Layout({ children }) {
  const { pathname } = useLocation();
  const isApp = APP_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const content = children || <Outlet />;

  return (
    <>
      {isApp ? <AppShell>{content}</AppShell> : <MarketingShell>{content}</MarketingShell>}
      <GigMatchLauncher />
    </>
  );
}