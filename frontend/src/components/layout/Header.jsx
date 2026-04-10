import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import NotificationBell from '../common/NotificationBell';
import SearchBar from '../common/SearchBar';
import Avatar from '../ui/Avatar';

const breadcrumbMap = {
  '/insurer': 'Home',
  '/insurer/onboarding': 'Onboarding',
  '/insurer/products': 'Policy Products',
  '/insurer/claims': 'Claims',
  '/intake': 'Dashboard',
  '/intake/new': 'Submit Claim',
  '/intake/submissions': 'My Submissions',
  '/intake/queries': 'Queries',
  '/processor': 'Dashboard',
  '/processor/pre-auth': 'Pre-Auth Queue',
  '/processor/final-claims': 'Final Claims',
  '/processor/history': 'History',
  '/manager': 'Dashboard',
  '/manager/claims': 'All Claims',
  '/manager/processors': 'Processors',
  '/manager/escalations': 'Escalations',
  '/manager/insurers': 'Insurers',
  '/manager/reports': 'Reports',
  '/manager/pipeline': 'Pipeline',
  '/manager/users': 'Users',
};

export default function Header() {
  const location = useLocation();
  const { user } = useAuth();
  const pageTitle = breadcrumbMap[location.pathname] || 'ClaimFlow AI';

  return (
    <header className="h-16 border-b border-white/5 bg-dark-900/50 backdrop-blur-md flex items-center justify-between px-6 sticky top-0 z-40">
      <div>
        <h2 className="text-lg font-semibold text-dark-100">{pageTitle}</h2>
      </div>
      <div className="flex items-center gap-3">
        <SearchBar />
        <NotificationBell />
      </div>
    </header>
  );
}
