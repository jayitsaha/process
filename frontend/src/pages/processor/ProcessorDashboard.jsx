import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  HiDocumentText, HiShieldCheck, HiClipboardCheck, HiCheckCircle,
  HiExclamation, HiArrowRight, HiRefresh, HiClock
} from 'react-icons/hi';
import { getMyQueue, getPreAuthQueue, getFinalClaimsQueue, getClaimStats } from '../../api/claims';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../../components/ui/StatCard';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import StatusBadge from '../../components/ui/StatusBadge';
import SLATimer from '../../components/ui/SLATimer';
import Skeleton, { SkeletonCard } from '../../components/ui/Skeleton';
import { formatCurrency, formatTimeAgo } from '../../lib/formatters';
import { cn } from '../../lib/utils';

export default function ProcessorDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [preAuthClaims, setPreAuthClaims] = useState([]);
  const [finalClaims, setFinalClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [slaAlerts, setSlaAlerts] = useState([]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsRes, preAuthRes, finalRes] = await Promise.allSettled([
        getClaimStats(),
        getPreAuthQueue(),
        getFinalClaimsQueue(),
      ]);

      if (statsRes.status === 'fulfilled') {
        setStats(statsRes.value.data || statsRes.value);
      }
      if (preAuthRes.status === 'fulfilled') {
        const claims = preAuthRes.value.data || preAuthRes.value.claims || preAuthRes.value || [];
        setPreAuthClaims(Array.isArray(claims) ? claims.slice(0, 5) : []);
        // Check for SLA alerts
        const urgent = (Array.isArray(claims) ? claims : []).filter(c => {
          if (!c.slaDeadline) return false;
          const remaining = new Date(c.slaDeadline) - new Date();
          return remaining < 2 * 60 * 60 * 1000 && remaining > 0;
        });
        setSlaAlerts(urgent);
      }
      if (finalRes.status === 'fulfilled') {
        const claims = finalRes.value.data || finalRes.value.claims || finalRes.value || [];
        setFinalClaims(Array.isArray(claims) ? claims.slice(0, 5) : []);
      }
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const activeClaims = stats?.activeClaims ?? stats?.active ?? preAuthClaims.length + finalClaims.length;
  const preAuthUrgent = stats?.preAuthUrgent ?? slaAlerts.length;
  const finalReady = stats?.finalClaimsReady ?? stats?.finalReady ?? finalClaims.length;
  const completedToday = stats?.completedToday ?? stats?.todayCompleted ?? 0;

  return (
    <div className="space-y-6" style={{ animation: 'fadeUp 0.5s ease-out' }}>
      {/* SLA Alert Banner */}
      {slaAlerts.length > 0 && (
        <div className="relative overflow-hidden rounded-xl bg-rose-500/10 border border-rose-500/20 backdrop-blur-sm p-4 shadow-[0_0_30px_rgba(244,63,94,0.1)] animate-pulse-glow">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_50%,rgba(244,63,94,0.1),transparent_70%)]" />
          <div className="relative flex items-center gap-3">
            <div className="p-2 rounded-lg bg-rose-500/20">
              <HiExclamation className="w-5 h-5 text-rose-400 animate-pulse" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-rose-300">
                {slaAlerts.length} claim{slaAlerts.length > 1 ? 's' : ''} nearing SLA breach
              </p>
              <p className="text-xs text-rose-400/70 mt-0.5">
                {slaAlerts.map(c => c.claimNumber).join(', ')} &mdash; Immediate attention required
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/processor/pre-auth')}
              className="border-rose-500/30 text-rose-400 hover:bg-rose-500/10 btn-shine"
            >
              View Queue
              <HiArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      )}

      {/* Welcome + Refresh */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-dark-100">
            Welcome back, {user?.name?.split(' ')[0] || 'Processor'}
          </h1>
          <p className="text-sm text-dark-400 mt-0.5">Here&apos;s your claim processing overview</p>
        </div>
        <Button variant="ghost" size="sm" onClick={fetchData} disabled={loading}>
          <HiRefresh className={cn('w-4 h-4', loading && 'animate-spin')} />
          Refresh
        </Button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {loading ? (
          <>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </>
        ) : (
          <>
            <StatCard
              title="Active Claims"
              value={activeClaims}
              subtitle="In your queue"
              icon={HiDocumentText}
            />
            <StatCard
              title="Pre-Auth Urgent"
              value={preAuthUrgent}
              subtitle="Nearing SLA breach"
              icon={HiShieldCheck}
              className={preAuthUrgent > 0 ? 'border-amber-500/20' : ''}
            />
            <StatCard
              title="Final Claims Ready"
              value={finalReady}
              subtitle="Awaiting review"
              icon={HiClipboardCheck}
            />
            <StatCard
              title="Completed Today"
              value={completedToday}
              subtitle="Decisions made"
              icon={HiCheckCircle}
            />
          </>
        )}
      </div>

      {/* Quick Actions */}
      <div className="flex gap-3 flex-wrap">
        <Button variant="primary" size="sm" className="btn-shine" onClick={() => navigate('/processor/pre-auth')}>
          <HiShieldCheck className="w-4 h-4" />
          Pre-Auth Queue
        </Button>
        <Button variant="secondary" size="sm" className="btn-shine" onClick={() => navigate('/processor/final-claims')}>
          <HiDocumentText className="w-4 h-4" />
          Final Claims
        </Button>
        <Button variant="ghost" size="sm" className="btn-shine" onClick={() => navigate('/processor/history')}>
          <HiClock className="w-4 h-4" />
          My History
        </Button>
      </div>

      {/* Split View: Pre-Auth + Final Claims */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pre-Auth Queue Mini Table */}
        <div className="glass p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-1 h-5 bg-gradient-to-b from-accent-teal to-transparent rounded-full" />
            <h3 className="text-xs font-semibold text-dark-300 uppercase tracking-wider">Pre-Auth Queue</h3>
          </div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-dark-200 uppercase tracking-wider flex items-center gap-2">
              <HiShieldCheck className="w-4 h-4 text-accent-violet" />
              Pre-Auth Queue
            </h3>
            <button
              onClick={() => navigate('/processor/pre-auth')}
              className="text-xs text-accent-teal hover:text-teal-300 flex items-center gap-1 transition-colors"
            >
              View all <HiArrowRight className="w-3 h-3" />
            </button>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : preAuthClaims.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm text-dark-500">No pre-auth claims in queue</p>
            </div>
          ) : (
            <div className="space-y-2">
              {preAuthClaims.map((claim) => (
                <button
                  key={claim._id || claim.id}
                  onClick={() => navigate(`/processor/claims/${claim._id || claim.id}`)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-dark-700/50 transition-colors group text-left"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-mono font-medium text-dark-200 group-hover:text-accent-teal transition-colors">
                        {claim.claimNumber}
                      </span>
                      <StatusBadge status={claim.status} />
                    </div>
                    <p className="text-xs text-dark-500 truncate mt-0.5">
                      {claim.patient?.name || 'Patient'} &bull; {claim.hospital?.name || 'Hospital'}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-mono text-dark-300">{formatCurrency(claim.claimedAmount)}</p>
                    {claim.slaDeadline && (
                      <SLATimer deadline={claim.slaDeadline} isBreached={claim.slaBreached} />
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Final Claims Mini Table */}
        <div className="glass p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-1 h-5 bg-gradient-to-b from-accent-teal to-transparent rounded-full" />
            <h3 className="text-xs font-semibold text-dark-300 uppercase tracking-wider">Final Claims</h3>
          </div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-dark-200 uppercase tracking-wider flex items-center gap-2">
              <HiDocumentText className="w-4 h-4 text-blue-400" />
              Final Claims
            </h3>
            <button
              onClick={() => navigate('/processor/final-claims')}
              className="text-xs text-accent-teal hover:text-teal-300 flex items-center gap-1 transition-colors"
            >
              View all <HiArrowRight className="w-3 h-3" />
            </button>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : finalClaims.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm text-dark-500">No final claims in queue</p>
            </div>
          ) : (
            <div className="space-y-2">
              {finalClaims.map((claim) => (
                <button
                  key={claim._id || claim.id}
                  onClick={() => navigate(`/processor/claims/${claim._id || claim.id}`)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-dark-700/50 transition-colors group text-left"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-mono font-medium text-dark-200 group-hover:text-accent-teal transition-colors">
                        {claim.claimNumber}
                      </span>
                      <StatusBadge status={claim.status} />
                    </div>
                    <p className="text-xs text-dark-500 truncate mt-0.5">
                      {claim.patient?.name || 'Patient'} &bull; {claim.hospital?.name || 'Hospital'}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm font-mono text-dark-300">{formatCurrency(claim.claimedAmount)}</p>
                    <p className="text-[10px] text-dark-500">{formatTimeAgo(claim.createdAt)}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
