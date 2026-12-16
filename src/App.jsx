import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import NavigationTracker from '@/lib/NavigationTracker'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ProtectedRoute from '@/components/ProtectedRoute';
import { LOGO_URL } from '@/components/gig/Logo';
import Layout from '@/Layout';

import Landing from '@/pages/Landing';
import HowItWorks from '@/pages/HowItWorks';
import Trades from '@/pages/Trades';
import BecomeWorker from '@/pages/BecomeWorker';
import Register from '@/pages/Register';
import Onboarding from '@/pages/Onboarding';
import Terms from '@/pages/Terms';
import Privacy from '@/pages/Privacy';
import Contact from '@/pages/Contact';

import CustomerDashboard from '@/pages/CustomerDashboard';
import PostJob from '@/pages/PostJob';
import Marketplace from '@/pages/Marketplace';
import WorkerProfile from '@/pages/WorkerProfile';
import JobDetail from '@/pages/JobDetail';
import MyJobs from '@/pages/MyJobs';
import Payments from '@/pages/Payments';
import Messages from '@/pages/Messages';
import Assistant from '@/pages/Assistant';
import Milestones from '@/pages/Milestones';
import AccountSettings from '@/pages/AccountSettings';
import Subscription from '@/pages/Subscription';
import BookingCalendar from '@/pages/BookingCalendar';
import WorkerSchedule from '@/pages/WorkerSchedule';
import Reliability from '@/pages/Reliability';
import Agreements from '@/pages/Agreements';
import ReportProblem from '@/pages/ReportProblem';

import WorkerDashboard from '@/pages/WorkerDashboard';
import WorkerProfileEdit from '@/pages/WorkerProfileEdit';
import Verification from '@/pages/Verification';
import AvailableJobs from '@/pages/AvailableJobs';
import Applications from '@/pages/Applications';
import Availability from '@/pages/Availability';
import Earnings from '@/pages/Earnings';

import AdminDashboard from '@/pages/admin/AdminDashboard';
import AdminUsers from '@/pages/admin/AdminUsers';
import AdminVerifications from '@/pages/admin/AdminVerifications';
import AdminJobs from '@/pages/admin/AdminJobs';
import AdminPayments from '@/pages/admin/AdminPayments';
import AdminDisputes from '@/pages/admin/AdminDisputes';
import AdminTrades from '@/pages/admin/AdminTrades';
import AdminStates from '@/pages/admin/AdminStates';
import AdminComplianceMonitor from '@/pages/admin/AdminComplianceMonitor';
import AdminSettings from '@/pages/admin/AdminSettings';
import AdminAgreements from '@/pages/admin/AdminAgreements';
import AdminSubscriptions from '@/pages/admin/AdminSubscriptions';
import AdminReliability from '@/pages/admin/AdminReliability';
import AdminReviews from '@/pages/admin/AdminReviews';
import AdminAutoRules from '@/pages/admin/AdminAutoRules';
import AutomotiveCompliance from '@/pages/AutomotiveCompliance';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-4">
          <img src={LOGO_URL} alt="GIG" className="h-10 w-10 rounded-xl object-cover" />
          <div className="h-1 w-24 overflow-hidden rounded-full bg-black/10">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-brand-orange" />
          </div>
        </div>
      </div>
    );
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      navigateToLogin();
      return null;
    }
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Landing />} />
        <Route path="/how-it-works" element={<HowItWorks />} />
        <Route path="/trades" element={<Trades />} />
        <Route path="/become-a-worker" element={<BecomeWorker />} />
        <Route path="/register" element={<Register />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/contact" element={<Contact />} />

        <Route path="/onboarding" element={<ProtectedRoute><Onboarding /></ProtectedRoute>} />

        <Route path="/dashboard" element={<ProtectedRoute requireType="customer"><CustomerDashboard /></ProtectedRoute>} />
        <Route path="/post-job" element={<ProtectedRoute requireType="customer"><PostJob /></ProtectedRoute>} />
        <Route path="/marketplace" element={<ProtectedRoute><Marketplace /></ProtectedRoute>} />
        <Route path="/worker/:id" element={<ProtectedRoute><WorkerProfile /></ProtectedRoute>} />
        <Route path="/jobs/:id" element={<ProtectedRoute><JobDetail /></ProtectedRoute>} />
        <Route path="/my-jobs" element={<ProtectedRoute><MyJobs /></ProtectedRoute>} />
        <Route path="/payments" element={<ProtectedRoute><Payments /></ProtectedRoute>} />
        <Route path="/messages" element={<ProtectedRoute><Messages /></ProtectedRoute>} />
        <Route path="/assistant" element={<ProtectedRoute><Assistant /></ProtectedRoute>} />
        <Route path="/account" element={<ProtectedRoute><AccountSettings /></ProtectedRoute>} />
        <Route path="/subscription" element={<ProtectedRoute><Subscription /></ProtectedRoute>} />
        <Route path="/book" element={<ProtectedRoute requireType="customer"><BookingCalendar /></ProtectedRoute>} />
        <Route path="/agreements" element={<ProtectedRoute><Agreements /></ProtectedRoute>} />
        <Route path="/report" element={<ProtectedRoute><ReportProblem /></ProtectedRoute>} />

        <Route path="/worker" element={<ProtectedRoute requireType="worker"><WorkerDashboard /></ProtectedRoute>} />
        <Route path="/worker-profile" element={<ProtectedRoute requireType="worker"><WorkerProfileEdit /></ProtectedRoute>} />
        <Route path="/verification" element={<ProtectedRoute requireType="worker"><Verification /></ProtectedRoute>} />
        <Route path="/available-jobs" element={<ProtectedRoute requireType="worker"><AvailableJobs /></ProtectedRoute>} />
        <Route path="/applications" element={<ProtectedRoute requireType="worker"><Applications /></ProtectedRoute>} />
        <Route path="/availability" element={<ProtectedRoute requireType="worker"><Availability /></ProtectedRoute>} />
        <Route path="/schedule" element={<ProtectedRoute requireType="worker"><WorkerSchedule /></ProtectedRoute>} />
        <Route path="/reliability" element={<ProtectedRoute requireType="worker"><Reliability /></ProtectedRoute>} />
        <Route path="/automotive-compliance" element={<ProtectedRoute requireType="worker"><AutomotiveCompliance /></ProtectedRoute>} />
        <Route path="/earnings" element={<ProtectedRoute requireType="worker"><Earnings /></ProtectedRoute>} />
        <Route path="/milestones" element={<ProtectedRoute><Milestones /></ProtectedRoute>} />

        <Route path="/admin" element={<ProtectedRoute requireAdmin><AdminDashboard /></ProtectedRoute>} />
        <Route path="/admin/users" element={<ProtectedRoute requireAdmin><AdminUsers /></ProtectedRoute>} />
        <Route path="/admin/verifications" element={<ProtectedRoute requireAdmin><AdminVerifications /></ProtectedRoute>} />
        <Route path="/admin/jobs" element={<ProtectedRoute requireAdmin><AdminJobs /></ProtectedRoute>} />
        <Route path="/admin/payments" element={<ProtectedRoute requireAdmin><AdminPayments /></ProtectedRoute>} />
        <Route path="/admin/disputes" element={<ProtectedRoute requireAdmin><AdminDisputes /></ProtectedRoute>} />
        <Route path="/admin/trades" element={<ProtectedRoute requireAdmin><AdminTrades /></ProtectedRoute>} />
        <Route path="/admin/states" element={<ProtectedRoute requireAdmin><AdminStates /></ProtectedRoute>} />
        <Route path="/admin/compliance" element={<ProtectedRoute requireAdmin><AdminComplianceMonitor /></ProtectedRoute>} />
        <Route path="/admin/settings" element={<ProtectedRoute requireAdmin><AdminSettings /></ProtectedRoute>} />
        <Route path="/admin/agreements" element={<ProtectedRoute requireAdmin><AdminAgreements /></ProtectedRoute>} />
        <Route path="/admin/subscriptions" element={<ProtectedRoute requireAdmin><AdminSubscriptions /></ProtectedRoute>} />
        <Route path="/admin/reliability" element={<ProtectedRoute requireAdmin><AdminReliability /></ProtectedRoute>} />
        <Route path="/admin/reviews" element={<ProtectedRoute requireAdmin><AdminReviews /></ProtectedRoute>} />
        <Route path="/admin/auto-rules" element={<ProtectedRoute requireAdmin><AdminAutoRules /></ProtectedRoute>} />
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <NavigationTracker />
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  );
}

export default App