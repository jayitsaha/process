import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Area, AreaChart } from 'recharts';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { getInsurerStats } from '../../api/insurers';
import { getPolicies } from '../../api/policies';
import PageHeader from '../../components/layout/PageHeader';
import StatCard from '../../components/ui/StatCard';
import Card, { CardHeader, CardTitle } from '../../components/ui/Card';
import StatusBadge from '../../components/ui/StatusBadge';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Skeleton, { SkeletonCard } from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { cn } from '../../lib/utils';
import {
  HiCollection, HiUserGroup, HiDocumentText, HiShieldCheck,
  HiArrowRight, HiTrendingUp, HiClock, HiLightningBolt
} from 'react-icons/hi';

function formatCurrency(val) {
  if (!val) return 'INR 0';
  return `INR ${Number(val).toLocaleString('en-IN')}`;
}

function formatDate(dateStr) {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-dark-800 border border-dark-600 rounded-lg px-3 py-2 shadow-xl">
      <p className="text-xs text-dark-400 mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} className="text-sm font-medium" style={{ color: p.color }}>
          {p.name}: {p.value}
        </p>
      ))}
    </div>
  );
};

export default function InsurerHomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [policies, setPolicies] = useState([]);
  const [recentClaims, setRecentClaims] = useState([]);
  const [trendData, setTrendData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const insurerId = user?.insurerId || user?.insurer;
        const [statsRes, policiesRes] = await Promise.allSettled([
          insurerId ? getInsurerStats(insurerId) : Promise.resolve(null),
          getPolicies(),
        ]);

        if (statsRes.status === 'fulfilled' && statsRes.value) {
          const data = statsRes.value.data || statsRes.value;
          setStats(data);
          setRecentClaims(data.recentClaims || []);
          setTrendData(data.claimsTrend || generateMockTrend());
        } else {
          setStats({
            activeProducts: 0,
            totalMembers: 0,
            claimsThisMonth: 0,
            slaCompliance: 0,
          });
          setTrendData(generateMockTrend());
        }

        if (policiesRes.status === 'fulfilled') {
          const pData = policiesRes.value?.data || policiesRes.value || [];
          setPolicies(Array.isArray(pData) ? pData : []);
        }
      } catch (err) {
        toast.error('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [user]);

  function generateMockTrend() {
    const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr'];
    return months.map(m => ({
      month: m,
      claims: Math.floor(Math.random() * 40) + 10,
      approved: Math.floor(Math.random() * 25) + 5,
    }));
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-72 lg:col-span-2" />
          <Skeleton className="h-72" />
        </div>
      </div>
    );
  }

  const statCards = [
    {
      title: 'Active Products',
      value: stats?.activeProducts ?? policies.length,
      icon: HiCollection,
      trend: 12,
      trendUp: true,
      subtitle: 'Policy products',
    },
    {
      title: 'Total Members',
      value: (stats?.totalMembers || 0).toLocaleString('en-IN'),
      icon: HiUserGroup,
      trend: 8,
      trendUp: true,
      subtitle: 'Covered lives',
    },
    {
      title: 'Claims This Month',
      value: stats?.claimsThisMonth || 0,
      icon: HiDocumentText,
      trend: -3,
      trendUp: false,
      subtitle: `${new Date().toLocaleString('en-IN', { month: 'long' })} ${new Date().getFullYear()}`,
    },
    {
      title: 'SLA Compliance',
      value: `${stats?.slaCompliance || 95}%`,
      icon: HiShieldCheck,
      trend: 2,
      trendUp: true,
      subtitle: 'On-time processing',
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in" style={{ animation: 'fadeUp 0.5s ease-out' }}>
      <PageHeader
        title={`Welcome back, ${user?.name?.split(' ')[0] || 'Admin'}`}
        description="Here's your insurance operations overview"
        actions={
          <Button onClick={() => navigate('/insurer/onboarding')}>
            <HiLightningBolt className="w-4 h-4" />
            New Onboarding
          </Button>
        }
      />

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s) => (
          <div key={s.title} className="cyber-corners">
            <StatCard {...s} />
          </div>
        ))}
      </div>

      {/* Main content row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Claims Trend Chart */}
        <Card className="glass-card lg:col-span-2 scan-overlay">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Claims Trend</CardTitle>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-accent-teal" />
                  <span className="text-xs text-dark-400">Total</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  <span className="text-xs text-dark-400">Approved</span>
                </div>
              </div>
            </div>
          </CardHeader>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="tealGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#14b8a6" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#14b8a6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="greenGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#34d399" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#34d399" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                <RechartsTooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="claims" stroke="#14b8a6" strokeWidth={2} fill="url(#tealGrad)" name="Total" />
                <Area type="monotone" dataKey="approved" stroke="#34d399" strokeWidth={2} fill="url(#greenGrad)" name="Approved" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Quick Links / Products */}
        <Card className="glass-card">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-1 h-6 bg-gradient-to-b from-accent-violet to-transparent rounded-full" />
            <h3 className="text-sm font-semibold text-dark-200 uppercase tracking-wider">Policy Products</h3>
            <div className="flex-1 h-[1px] bg-gradient-to-r from-white/[0.06] to-transparent" />
          </div>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Policy Products</CardTitle>
              <Link to="/insurer/products" className="text-xs text-accent-teal hover:underline">View all</Link>
            </div>
          </CardHeader>
          {policies.length === 0 ? (
            <EmptyState
              icon={HiCollection}
              title="No products yet"
              description="Start onboarding to create your first policy product"
              action={
                <Button size="sm" onClick={() => navigate('/insurer/onboarding')}>
                  Start Onboarding
                </Button>
              }
            />
          ) : (
            <div className="space-y-3">
              {policies.slice(0, 5).map((p) => (
                <Link
                  key={p._id || p.id}
                  to={`/insurer/products/${p._id || p.id}`}
                  className="flex items-center justify-between p-3 rounded-lg bg-dark-800/50 hover:bg-dark-800 transition-colors group"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-dark-200 truncate group-hover:text-accent-teal transition-colors">
                      {p.name || p.productName}
                    </p>
                    <p className="text-xs text-dark-500 mt-0.5">{p.type || 'Group Health'}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Badge variant={p.status === 'active' ? 'emerald' : 'amber'}>
                      {p.status || 'active'}
                    </Badge>
                    <HiArrowRight className="w-4 h-4 text-dark-500 group-hover:text-accent-teal transition-colors" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Recent Claims Table */}
      <Card className="glass-card">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-1 h-6 bg-gradient-to-b from-accent-teal to-transparent rounded-full" />
          <h3 className="text-sm font-semibold text-dark-200 uppercase tracking-wider">Recent Claims</h3>
          <div className="flex-1 h-[1px] bg-gradient-to-r from-white/[0.06] to-transparent" />
        </div>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Recent Claims</CardTitle>
            <Link to="/insurer/claims" className="text-xs text-accent-teal hover:underline flex items-center gap-1">
              View all claims <HiArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </CardHeader>

        {recentClaims.length === 0 ? (
          <EmptyState
            icon={HiDocumentText}
            title="No recent claims"
            description="Claims will appear here once submitted by the TPA"
          />
        ) : (
          <div className="overflow-x-auto -mx-6">
            <table className="w-full min-w-[640px]">
              <thead>
                <tr className="border-b border-dark-700">
                  <th className="px-6 py-3 text-left text-xs font-medium text-dark-400 uppercase">Claim #</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-dark-400 uppercase">Patient</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-dark-400 uppercase">Hospital</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-dark-400 uppercase">Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-dark-400 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-dark-400 uppercase">Date</th>
                </tr>
              </thead>
              <tbody>
                {recentClaims.slice(0, 10).map((claim) => (
                  <tr
                    key={claim._id || claim.id || claim.claimNumber}
                    className="border-b border-dark-800 hover:bg-dark-800/50 transition-colors cursor-pointer"
                    onClick={() => navigate(`/insurer/claims/${claim._id || claim.id}`)}
                  >
                    <td className="px-6 py-3">
                      <span className="text-sm font-mono text-accent-teal">{claim.claimNumber || '-'}</span>
                    </td>
                    <td className="px-6 py-3">
                      <p className="text-sm text-dark-200">{claim.patientName || claim.patient?.name || '-'}</p>
                    </td>
                    <td className="px-6 py-3">
                      <p className="text-sm text-dark-300">{claim.hospitalName || claim.hospital?.name || '-'}</p>
                    </td>
                    <td className="px-6 py-3">
                      <span className="text-sm font-medium text-dark-200">{formatCurrency(claim.claimedAmount || claim.amount)}</span>
                    </td>
                    <td className="px-6 py-3">
                      <StatusBadge status={claim.status} />
                    </td>
                    <td className="px-6 py-3">
                      <span className="text-xs text-dark-400">{formatDate(claim.createdAt || claim.submittedAt)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
