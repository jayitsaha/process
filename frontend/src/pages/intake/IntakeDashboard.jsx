import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { HiPlus, HiDocumentAdd, HiClipboardList, HiQuestionMarkCircle, HiCheckCircle, HiArrowRight, HiClock } from 'react-icons/hi';
import PageHeader from '../../components/layout/PageHeader';
import StatCard from '../../components/ui/StatCard';
import StatusBadge from '../../components/ui/StatusBadge';
import Button from '../../components/ui/Button';
import Skeleton, { SkeletonCard } from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { PipelineStatusCompact } from '../../components/intake/PipelineStatusIndicator';
import { getMySubmissions } from '../../api/claims';

function formatDate(dateStr) {
  if (!dateStr) return '--';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export default function IntakeDashboard() {
  const navigate = useNavigate();
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getMySubmissions()
      .then((res) => {
        const list = res.data || res || [];
        setSubmissions(Array.isArray(list) ? list : []);
      })
      .catch(() => setSubmissions([]))
      .finally(() => setLoading(false));
  }, []);

  // Compute stats
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const submittedToday = submissions.filter((c) => new Date(c.createdAt) >= today).length;
  const inPipeline = submissions.filter((c) => ['intake', 'ai_processing', 'pending_docs'].includes(c.status)).length;
  const pendingQueries = submissions.filter((c) => c.status === 'query_raised').length;
  const completed = submissions.filter((c) => ['approved', 'rejected', 'settled', 'pre_auth_approved'].includes(c.status)).length;

  const recentClaims = submissions.slice(0, 5);

  return (
    <div style={{ animation: 'fadeUp 0.5s ease-out' }}>
      <PageHeader
        title="Intake Dashboard"
        description="Submit and track insurance claims through the AI pipeline"
        actions={
          <Button onClick={() => navigate('/intake/new')}>
            <HiPlus className="w-4 h-4" />
            Submit New Claim
          </Button>
        }
      />

      {/* Stat Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="cyber-corners">
            <StatCard
              title="Submitted Today"
              value={submittedToday}
              icon={HiDocumentAdd}
              subtitle="Claims entered today"
            />
          </div>
          <div className="cyber-corners">
            <StatCard
              title="In Pipeline"
              value={inPipeline}
              icon={HiClipboardList}
              subtitle="Processing through AI"
            />
          </div>
          <div className="cyber-corners">
            <StatCard
              title="Pending Queries"
              value={pendingQueries}
              icon={HiQuestionMarkCircle}
              subtitle={pendingQueries > 0 ? 'Requires your attention' : 'No open queries'}
            />
          </div>
          <div className="cyber-corners">
            <StatCard
              title="Completed"
              value={completed}
              icon={HiCheckCircle}
              subtitle="Approved or settled"
            />
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <Link
          to="/intake/new"
          className="glass glow-border-teal p-5 group hover:bg-glass-medium hover:border-white/10 transition-all duration-300 cursor-pointer hover:-translate-y-0.5"
        >
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-gradient-to-br from-accent-teal/20 to-teal-600/10 group-hover:from-accent-teal/30 group-hover:to-teal-600/20 transition-all">
              <HiDocumentAdd className="w-6 h-6 text-accent-teal" />
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-dark-100">Submit New Claim</h3>
              <p className="text-xs text-dark-500 mt-0.5">Upload documents and submit</p>
            </div>
            <HiArrowRight className="w-4 h-4 text-dark-500 group-hover:text-accent-teal group-hover:translate-x-1 transition-all" />
          </div>
        </Link>
        <Link
          to="/intake/submissions"
          className="glass p-5 group hover:bg-glass-medium hover:border-white/10 transition-all duration-300 cursor-pointer hover:-translate-y-0.5"
        >
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-gradient-to-br from-blue-500/20 to-blue-600/10 group-hover:from-blue-500/30 group-hover:to-blue-600/20 transition-all">
              <HiClipboardList className="w-6 h-6 text-blue-400" />
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-dark-100">My Submissions</h3>
              <p className="text-xs text-dark-500 mt-0.5">{submissions.length} total claims</p>
            </div>
            <HiArrowRight className="w-4 h-4 text-dark-500 group-hover:text-blue-400 group-hover:translate-x-1 transition-all" />
          </div>
        </Link>
        <Link
          to="/intake/queries"
          className="glass p-5 group hover:bg-glass-medium hover:border-white/10 transition-all duration-300 cursor-pointer hover:-translate-y-0.5"
        >
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-xl bg-gradient-to-br from-amber-500/20 to-amber-600/10 group-hover:from-amber-500/30 group-hover:to-amber-600/20 transition-all">
              <HiQuestionMarkCircle className="w-6 h-6 text-amber-400" />
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-dark-100">Open Queries</h3>
              <p className="text-xs text-dark-500 mt-0.5">{pendingQueries} pending response{pendingQueries !== 1 ? 's' : ''}</p>
            </div>
            <HiArrowRight className="w-4 h-4 text-dark-500 group-hover:text-amber-400 group-hover:translate-x-1 transition-all" />
          </div>
        </Link>
      </div>

      {/* Recent Submissions */}
      <div className="glass overflow-hidden">
        <div className="px-5 py-4 border-b border-dark-700 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-1 h-6 bg-gradient-to-b from-accent-teal to-transparent rounded-full" />
            <h3 className="text-sm font-semibold text-dark-200 uppercase tracking-wider">Recent Submissions</h3>
            <div className="flex-1 h-[1px] bg-gradient-to-r from-white/[0.06] to-transparent" />
          </div>
          <Link to="/intake/submissions" className="text-xs text-accent-teal hover:text-teal-300 transition-colors flex items-center gap-1">
            View all <HiArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {loading ? (
          <div className="p-5 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : recentClaims.length === 0 ? (
          <EmptyState
            icon={HiClipboardList}
            title="No submissions yet"
            description="Submit your first claim to get started"
            action={
              <Button size="sm" onClick={() => navigate('/intake/new')}>
                <HiPlus className="w-4 h-4" />
                Submit Claim
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-dark-700">
                  <th className="px-5 py-3 text-left text-xs font-medium text-dark-400 uppercase tracking-wider">Claim #</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-dark-400 uppercase tracking-wider">Insurer</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-dark-400 uppercase tracking-wider">Hospital</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-dark-400 uppercase tracking-wider">Submitted</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-dark-400 uppercase tracking-wider">Status</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-dark-400 uppercase tracking-wider">AI Status</th>
                </tr>
              </thead>
              <tbody>
                {recentClaims.map((claim) => (
                  <tr
                    key={claim._id}
                    className="border-b border-dark-800 hover:bg-dark-800/50 transition-colors cursor-pointer"
                    onClick={() => navigate('/intake/submissions')}
                  >
                    <td className="px-5 py-3 text-sm font-mono text-accent-teal">
                      {claim.claimNumber || claim._id?.slice(-8)}
                    </td>
                    <td className="px-5 py-3 text-sm text-dark-200">
                      {claim.insurerName || claim.insurer?.companyName || '--'}
                    </td>
                    <td className="px-5 py-3 text-sm text-dark-300">
                      {claim.hospitalName || claim.hospital?.name || '--'}
                    </td>
                    <td className="px-5 py-3 text-sm text-dark-400 flex items-center gap-1.5">
                      <HiClock className="w-3.5 h-3.5" />
                      {formatDate(claim.createdAt)}
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={claim.status} />
                    </td>
                    <td className="px-5 py-3">
                      <PipelineStatusCompact status={claim.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
