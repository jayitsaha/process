import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  HiCollection, HiClock, HiShieldCheck, HiLightningBolt,
  HiExclamation, HiTrendingUp, HiRefresh,
} from 'react-icons/hi';
import { getClaimStats, getEscalated } from '../../api/claims';
import { getOverview, getProcessorWorkload } from '../../api/reports';
import StatCard from '../../components/ui/StatCard';
import Skeleton, { SkeletonCard } from '../../components/ui/Skeleton';
import StatusBadge from '../../components/ui/StatusBadge';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import ClaimsByStatusChart from '../../components/charts/ClaimsByStatusChart';
import ClaimsTrendChart from '../../components/charts/ClaimsTrendChart';
import SLAComplianceChart from '../../components/charts/SLAComplianceChart';
import ProcessorWorkloadChart from '../../components/charts/ProcessorWorkloadChart';
import PipelineFunnel from '../../components/manager/PipelineFunnel';
import { formatCurrency, formatTimeAgo } from '../../lib/formatters';

export default function ManagerDashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [overview, setOverview] = useState(null);
  const [workload, setWorkload] = useState([]);
  const [escalations, setEscalations] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const [statsRes, overviewRes, workloadRes, escalatedRes] = await Promise.allSettled([
        getClaimStats(),
        getOverview(),
        getProcessorWorkload(),
        getEscalated(),
      ]);

      if (statsRes.status === 'fulfilled') setStats(statsRes.value.data || statsRes.value);
      if (overviewRes.status === 'fulfilled') setOverview(overviewRes.value.data || overviewRes.value);
      if (workloadRes.status === 'fulfilled') setWorkload(workloadRes.value.data || workloadRes.value.processors || workloadRes.value || []);
      if (escalatedRes.status === 'fulfilled') {
        const esc = escalatedRes.value.data || escalatedRes.value.claims || escalatedRes.value || [];
        setEscalations(Array.isArray(esc) ? esc.slice(0, 5) : []);
      }
    } catch (err) {
      console.error('Dashboard load error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // Derive chart data from stats/overview
  const statusChartData = stats?.byStatus
    ? Object.entries(stats.byStatus).map(([name, value]) => {
        const colorMap = {
          intake: '#6b7280', ai_processing: '#3b82f6', pending_docs: '#f59e0b',
          ready_for_review: '#14b8a6', in_review: '#6366f1', query_raised: '#eab308',
          approved: '#10b981', rejected: '#f43f5e', escalated: '#f97316',
          pre_auth_approved: '#22c55e', settled: '#059669',
        };
        return { name: name.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()), value, color: colorMap[name] || '#6b7280' };
      })
    : [];

  const trendData = overview?.trends || overview?.claimsTrend || [];
  const slaData = overview?.slaCompliance || overview?.slaTrend || [];
  const pipelineData = overview?.pipeline || stats?.pipeline || {};

  const workloadChartData = Array.isArray(workload)
    ? workload.map(p => ({ name: p.name?.split(' ')[0] || 'N/A', claims: p.activeClaims || 0 }))
    : [];

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-4 w-72 mt-2" />
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-72 w-full" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" style={{ animation: 'fadeUp 0.5s ease-out' }}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-dark-100">Manager Dashboard</h1>
          <p className="text-sm text-dark-400 mt-1">
            Operations overview and team performance monitoring
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={() => fetchData(true)}
          disabled={refreshing}
          className="gap-2"
        >
          <HiRefresh className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="cyber-corners">
          <StatCard
            title="Total Active"
            value={stats?.totalActive ?? stats?.activeClaims ?? 0}
            icon={HiCollection}
            subtitle="Claims in pipeline"
            trend={stats?.activeGrowth}
            trendUp={stats?.activeGrowth > 0}
          />
        </div>
        <div className="cyber-corners">
          <StatCard
            title="Pre-Auth Pending"
            value={stats?.preAuthPending ?? stats?.pendingPreAuth ?? 0}
            icon={HiClock}
            subtitle="Awaiting review"
            className="hover:border-amber-500/30"
          />
        </div>
        <div className="cyber-corners">
          <StatCard
            title="SLA Compliance"
            value={`${stats?.slaCompliance ?? stats?.slaRate ?? 0}%`}
            icon={HiShieldCheck}
            subtitle="Within SLA targets"
            trend={stats?.slaChange}
            trendUp={stats?.slaChange > 0}
          />
        </div>
        <div className="cyber-corners">
          <StatCard
            title="Avg TAT"
            value={stats?.avgTAT ? `${stats.avgTAT}h` : stats?.averageTAT ? `${stats.averageTAT}h` : '0h'}
            icon={HiTrendingUp}
            subtitle="Turn-around time"
          />
        </div>
        <div className="cyber-corners">
          <StatCard
            title="Escalations"
            value={stats?.escalations ?? stats?.escalatedCount ?? 0}
            icon={HiExclamation}
            subtitle="Needs attention"
            className={stats?.escalations > 0 ? 'border border-orange-500/20' : ''}
          />
        </div>
        <div className="cyber-corners">
          <StatCard
            title="Today's Throughput"
            value={stats?.todayThroughput ?? stats?.todayProcessed ?? 0}
            icon={HiLightningBolt}
            subtitle="Claims processed today"
            trend={stats?.throughputChange}
            trendUp={stats?.throughputChange > 0}
          />
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Claims by Status */}
        <div className="glass-card scan-overlay">
          <ClaimsByStatusChart data={statusChartData} />
        </div>

        {/* Claims Trend */}
        <div className="glass-card scan-overlay">
          <ClaimsTrendChart data={trendData} />
        </div>

        {/* SLA Compliance */}
        <div className="glass-card scan-overlay">
          <SLAComplianceChart data={slaData} />
        </div>

        {/* Processor Workload */}
        <div className="glass-card scan-overlay">
          <ProcessorWorkloadChart data={workloadChartData} />
        </div>

        {/* Recent Escalations */}
        <div className="glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-1 h-5 bg-gradient-to-b from-rose-500 to-transparent rounded-full" />
              <h3 className="text-xs font-semibold text-dark-300 uppercase tracking-wider">Recent Escalations</h3>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/manager/escalated')}
              className="text-xs"
            >
              View All
            </Button>
          </div>
          {escalations.length === 0 ? (
            <div className="flex items-center justify-center h-48 text-dark-500 text-sm">
              No recent escalations
            </div>
          ) : (
            <div className="space-y-2">
              {escalations.map((esc, i) => (
                <div
                  key={esc._id || i}
                  className="flex items-center gap-3 p-3 rounded-lg bg-dark-800/50 hover:bg-dark-700/50 cursor-pointer transition-colors"
                  onClick={() => navigate(`/manager/claims/${esc._id || esc.id}`)}
                >
                  <div className="w-8 h-8 rounded-full bg-orange-500/20 flex items-center justify-center flex-shrink-0">
                    <HiExclamation className="w-4 h-4 text-orange-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-mono text-dark-200">{esc.claimNumber || 'N/A'}</span>
                      <StatusBadge status={esc.status || 'escalated'} />
                    </div>
                    <p className="text-xs text-dark-500 truncate mt-0.5">
                      {esc.escalationReason || esc.reason || 'Escalated for review'}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-medium text-dark-200">{formatCurrency(esc.claimedAmount || esc.amount)}</p>
                    <p className="text-[10px] text-dark-500">{formatTimeAgo(esc.escalatedAt || esc.updatedAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pipeline Funnel */}
        <div className="glow-border-violet">
          <PipelineFunnel data={pipelineData} />
        </div>
      </div>
    </div>
  );
}
