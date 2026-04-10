import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import ProtectedRoute from './components/layout/ProtectedRoute';
import AppShell from './components/layout/AppShell';
import ErrorBoundary from './components/common/ErrorBoundary';
import LoginPage from './pages/auth/LoginPage';
import HomePage from './pages/HomePage';

// Insurer Portal Pages
import InsurerHomePage from './pages/insurer/InsurerHomePage';
import OnboardingPage from './pages/insurer/OnboardingPage';
import OnboardingChatPage from './pages/insurer/OnboardingChatPage';
import PolicyProductsPage from './pages/insurer/PolicyProductsPage';
import PolicyProductDetailPage from './pages/insurer/PolicyProductDetailPage';
import InsurerClaimsDashboard from './pages/insurer/InsurerClaimsDashboard';
import InsurerClaimDetailPage from './pages/insurer/InsurerClaimDetailPage';

// TPA Intake Pages
import IntakeDashboard from './pages/intake/IntakeDashboard';
import ClaimIntakePage from './pages/intake/ClaimIntakePage';
import MySubmissionsPage from './pages/intake/MySubmissionsPage';
import QueriesPage from './pages/intake/QueriesPage';

// TPA Processor Pages
import ProcessorDashboard from './pages/processor/ProcessorDashboard';
import PreAuthQueuePage from './pages/processor/PreAuthQueuePage';
import FinalClaimsQueuePage from './pages/processor/FinalClaimsQueuePage';
import ClaimReviewPage from './pages/processor/ClaimReviewPage';
import MyHistoryPage from './pages/processor/MyHistoryPage';

// TPA Manager Pages
import ManagerDashboard from './pages/manager/ManagerDashboard';
import AllClaimsPage from './pages/manager/AllClaimsPage';
import ManagerClaimReviewPage from './pages/manager/ManagerClaimReviewPage';
import ProcessorWorkloadPage from './pages/manager/ProcessorWorkloadPage';
import EscalationsPage from './pages/manager/EscalationsPage';
import InsurerManagementPage from './pages/manager/InsurerManagementPage';
import ReportsPage from './pages/manager/ReportsPage';
import PipelineDashboardPage from './pages/manager/PipelineDashboardPage';
import UserManagementPage from './pages/manager/UserManagementPage';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
        <ErrorBoundary>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          {/* Insurer Portal */}
          <Route element={<ProtectedRoute roles={['insurer_admin']} />}>
            <Route element={<AppShell />}>
              <Route path="/insurer" element={<InsurerHomePage />} />
              <Route path="/insurer/onboarding" element={<OnboardingPage />} />
              <Route path="/insurer/onboarding/:sessionId" element={<OnboardingChatPage />} />
              <Route path="/insurer/products" element={<PolicyProductsPage />} />
              <Route path="/insurer/products/:productId" element={<PolicyProductDetailPage />} />
              <Route path="/insurer/claims" element={<InsurerClaimsDashboard />} />
              <Route path="/insurer/claims/:claimId" element={<InsurerClaimDetailPage />} />
            </Route>
          </Route>

          {/* TPA Intake */}
          <Route element={<ProtectedRoute roles={['tpa_intake']} />}>
            <Route element={<AppShell />}>
              <Route path="/intake" element={<IntakeDashboard />} />
              <Route path="/intake/new" element={<ClaimIntakePage />} />
              <Route path="/intake/submissions" element={<MySubmissionsPage />} />
              <Route path="/intake/queries" element={<QueriesPage />} />
            </Route>
          </Route>

          {/* TPA Processor */}
          <Route element={<ProtectedRoute roles={['tpa_processor']} />}>
            <Route element={<AppShell />}>
              <Route path="/processor" element={<ProcessorDashboard />} />
              <Route path="/processor/pre-auth" element={<PreAuthQueuePage />} />
              <Route path="/processor/final-claims" element={<FinalClaimsQueuePage />} />
              <Route path="/processor/claims/:claimId" element={<ClaimReviewPage />} />
              <Route path="/processor/history" element={<MyHistoryPage />} />
            </Route>
          </Route>

          {/* TPA Manager */}
          <Route element={<ProtectedRoute roles={['tpa_manager']} />}>
            <Route element={<AppShell />}>
              <Route path="/manager" element={<ManagerDashboard />} />
              <Route path="/manager/claims" element={<AllClaimsPage />} />
              <Route path="/manager/claims/:claimId" element={<ManagerClaimReviewPage />} />
              <Route path="/manager/processors" element={<ProcessorWorkloadPage />} />
              <Route path="/manager/escalations" element={<EscalationsPage />} />
              <Route path="/manager/insurers" element={<InsurerManagementPage />} />
              <Route path="/manager/reports" element={<ReportsPage />} />
              <Route path="/manager/pipeline" element={<PipelineDashboardPage />} />
              <Route path="/manager/users" element={<UserManagementPage />} />
            </Route>
          </Route>

          <Route path="/" element={<HomePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </ErrorBoundary>
        </SocketProvider>
      </AuthProvider>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#1e293b',
            color: '#f1f5f9',
            border: '1px solid rgba(255,255,255,0.1)',
          },
        }}
      />
    </BrowserRouter>
  );
}

export default App;
