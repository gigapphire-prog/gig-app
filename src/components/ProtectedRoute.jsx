import { useEffect } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';

export default function ProtectedRoute({ children, requireType, requireAdmin = false }) {
  const { user, isLoadingAuth, navigateToLogin } = useAuth();

  useEffect(() => {
    if (!isLoadingAuth && !user) navigateToLogin();
  }, [isLoadingAuth, user, navigateToLogin]);

  if (isLoadingAuth) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-black/10 border-t-brand-orange" />
      </div>
    );
  }

  if (!user) return null;

  const isAdmin = user.role === 'admin';

  // An account that never picked customer or worker finishes setup first,
  // instead of being told the area does not exist for them.
  if (!isAdmin && !user.account_type) return <Navigate to="/onboarding" replace />;

  // Same rule the app shell uses: anyone who is not a worker works as a customer.
  const accountType = user.account_type === 'worker' ? 'worker' : 'customer';
  const denied = (requireAdmin && !isAdmin) || (requireType && !isAdmin && accountType !== requireType);

  if (denied) {
    const home = isAdmin ? '/admin' : user.account_type === 'worker' ? '/worker' : '/dashboard';
    return (
      <div className="mx-auto max-w-md rounded-xl border border-black/10 bg-white p-8 text-center">
        <ShieldAlert className="mx-auto h-8 w-8 text-brand-orange" />
        <h2 className="mt-3 font-display text-lg font-extrabold">This area isn't available for your account</h2>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-brand-ink/55">
          GIG separates customer, worker and administrator workspaces. Head back to your dashboard to continue.
        </p>
        <Link to={home} className="mt-4 inline-flex rounded-full bg-brand-black px-5 py-2.5 text-[12.5px] font-semibold text-white">
          Go to my dashboard
        </Link>
      </div>
    );
  }

  return children;
}