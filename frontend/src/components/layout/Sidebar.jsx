import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../lib/utils';
import { getRoleLabel } from '../../lib/utils';
import Avatar from '../ui/Avatar';
import {
  HiHome, HiDocumentText, HiCollection, HiUsers, HiChartBar,
  HiUpload, HiInbox, HiQuestionMarkCircle, HiCog, HiLogout,
  HiShieldCheck, HiExclamationCircle, HiUserGroup, HiLightningBolt,
  HiChevronLeft, HiChevronRight, HiClipboardList
} from 'react-icons/hi';

const roleMenus = {
  insurer_admin: [
    { to: '/insurer', icon: HiHome, label: 'Home', end: true },
    { to: '/insurer/onboarding', icon: HiLightningBolt, label: 'Onboarding' },
    { to: '/insurer/products', icon: HiCollection, label: 'Policy Products' },
    { to: '/insurer/claims', icon: HiDocumentText, label: 'Claims' },
  ],
  tpa_intake: [
    { to: '/intake', icon: HiHome, label: 'Dashboard', end: true },
    { to: '/intake/new', icon: HiUpload, label: 'Submit Claim' },
    { to: '/intake/submissions', icon: HiInbox, label: 'My Submissions' },
    { to: '/intake/queries', icon: HiQuestionMarkCircle, label: 'Queries' },
  ],
  tpa_processor: [
    { to: '/processor', icon: HiHome, label: 'Dashboard', end: true },
    { to: '/processor/pre-auth', icon: HiShieldCheck, label: 'Pre-Auth Queue' },
    { to: '/processor/final-claims', icon: HiDocumentText, label: 'Final Claims' },
    { to: '/processor/history', icon: HiClipboardList, label: 'History' },
  ],
  tpa_manager: [
    { to: '/manager', icon: HiHome, label: 'Dashboard', end: true },
    { to: '/manager/claims', icon: HiDocumentText, label: 'All Claims' },
    { to: '/manager/processors', icon: HiUserGroup, label: 'Processors' },
    { to: '/manager/escalations', icon: HiExclamationCircle, label: 'Escalations' },
    { to: '/manager/insurers', icon: HiShieldCheck, label: 'Insurers' },
    { to: '/manager/reports', icon: HiChartBar, label: 'Reports' },
    { to: '/manager/pipeline', icon: HiLightningBolt, label: 'Pipeline' },
    { to: '/manager/users', icon: HiUsers, label: 'Users' },
  ],
};

export default function Sidebar() {
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const menus = roleMenus[user?.role] || [];

  return (
    <aside
      className={cn(
        'h-screen sticky top-0 flex flex-col border-r border-white/5 transition-all duration-300',
        'bg-dark-950/80 backdrop-blur-xl',
        collapsed ? 'w-16' : 'w-64'
      )}
    >
      {/* Logo */}
      <div className="p-4 flex items-center gap-3 border-b border-white/5">
        {!collapsed && (
          <div>
            <h1 className="text-lg font-bold text-gradient tracking-tight">
              ClaimFlow AI
            </h1>
            <p className="text-[9px] uppercase tracking-[0.2em] text-dark-500 mt-0.5">Command Center</p>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 rounded-lg hover:bg-dark-700 text-dark-400 ml-auto"
        >
          {collapsed ? <HiChevronRight className="w-4 h-4" /> : <HiChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Accent line */}
      <div className="mx-3 h-[1px] bg-gradient-to-r from-transparent via-accent-teal/20 to-transparent mb-2" />

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {menus.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200',
                isActive
                  ? 'bg-accent-teal/[0.08] text-accent-teal shadow-glow-teal border-l-2 border-accent-teal pl-[9px]'
                  : 'text-dark-400 hover:bg-white/[0.03] hover:text-dark-200 border-l-2 border-transparent pl-[9px]'
              )
            }
          >
            <item.icon className="w-5 h-5 flex-shrink-0" />
            {!collapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* User */}
      <div className="p-3 border-t border-white/[0.04]">
        <div className={cn('flex items-center gap-3', collapsed && 'justify-center')}>
          <Avatar name={user?.name} size="sm" />
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-dark-200 truncate">{user?.name}</p>
              <p className="text-xs text-dark-500">{getRoleLabel(user?.role)}</p>
            </div>
          )}
          {!collapsed && (
            <button onClick={logout} className="p-1.5 rounded-lg hover:bg-dark-700 text-dark-400">
              <HiLogout className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
