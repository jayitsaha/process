import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  HiExclamation, HiRefresh, HiShieldExclamation, HiClock,
  HiArrowRight, HiCheckCircle, HiUserCircle, HiChevronDown,
  HiChevronUp, HiLightningBolt, HiDocumentText
} from 'react-icons/hi';
import { getEscalated, assignClaim, overrideClaim, getClaimById } from '../../api/claims';
import { getUsers } from '../../api/auth';
import PageHeader from '../../components/layout/PageHeader';
import Card, { CardHeader, CardTitle } from '../../components/ui/Card';
import StatCard from '../../components/ui/StatCard';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import Select from '../../components/ui/Select';
import Input from '../../components/ui/Input';
import SearchInput from '../../components/ui/SearchInput';
import EmptyState from '../../components/ui/EmptyState';
import Skeleton, { SkeletonCard } from '../../components/ui/Skeleton';
import { formatCurrency, formatDateTime, formatTimeAgo } from '../../lib/formatters';
import { cn } from '../../lib/utils';

const PRIORITY_CONFIG = {
  high: { variant: 'rose', label: 'High Priority', icon: HiExclamation },
  medium: { variant: 'amber', label: 'Medium', icon: HiClock },
  low: { variant: 'blue', label: 'Low', icon: HiDocumentText },
};

export default function EscalationsPage() {
  const navigate = useNavigate();
  const [escalations, setEscalations] = useState([]);
  const [processors, setProcessors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [expandedDetail, setExpandedDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [showOverrideModal, setShowOverrideModal] = useState(false);
  const [showReassignModal, setShowReassignModal] = useState(false);
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [overrideForm, setOverrideForm] = useState({ decision: 'approved', reason: '', amount: '' });
  const [reassignProcessorId, setReassignProcessorId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [escRes, usersRes] = await Promise.allSettled([
        getEscalated(),
        getUsers(),
      ]);
      if (escRes.status === 'fulfilled') {
        const data = escRes.value.data || escRes.value.claims || escRes.value || [];
        setEscalations(Array.isArray(data) ? data : []);
      }
      if (usersRes.status === 'fulfilled') {
        const data = usersRes.value.data || usersRes.value.users || usersRes.value || [];
        setProcessors((Array.isArray(data) ? data : []).filter(u => u.role === 'tpa_processor'));
      }
    } catch (err) {
      toast.error('Failed to load escalations');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filtered = useMemo(() => {
    if (!search) return escalations;
    const q = search.toLowerCase();
    return escalations.filter(c =>
      (c.claimNumber || '').toLowerCase().includes(q) ||
      (c.patient?.name || c.patientName || '').toLowerCase().includes(q) ||
      (c.hospital?.name || c.hospitalName || '').toLowerCase().includes(q) ||
      (c.escalationReason || '').toLowerCase().includes(q)
    );
  }, [escalations, search]);

  const handleExpand = async (claim) => {
    const claimId = claim._id || claim.id;
    if (expandedId === claimId) {
      setExpandedId(null);
      setExpandedDetail(null);
      return;
    }
    setExpandedId(claimId);
    setDetailLoading(true);
    try {
      const res = await getClaimById(claimId);
      setExpandedDetail(res.data || res);
    } catch {
      setExpandedDetail(claim);
    } finally {
      setDetailLoading(false);
    }
  };

  const openOverride = (claim, e) => {
    e?.stopPropagation();
    setSelectedClaim(claim);
    setOverrideForm({ decision: 'approved', reason: '', amount: claim.claimedAmount || '' });
    setShowOverrideModal(true);
  };

  const openReassign = (claim, e) => {
    e?.stopPropagation();
    setSelectedClaim(claim);
    setReassignProcessorId('');
    setShowReassignModal(true);
  };

  const handleOverride = async () => {
    if (!selectedClaim || !overrideForm.reason.trim()) {
      toast.error('Please provide a reason');
      return;
    }
    setSubmitting(true);
    try {
      await overrideClaim(selectedClaim._id || selectedClaim.id, {
        decision: overrideForm.decision,
        reason: overrideForm.reason,
        approvedAmount: Number(overrideForm.amount) || undefined,
      });
      toast.success(`Claim ${overrideForm.decision} via manager override`);
      setShowOverrideModal(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Override failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReassign = async () => {
    if (!selectedClaim || !reassignProcessorId) {
      toast.error('Please select a processor');
      return;
    }
    setSubmitting(true);
    try {
      await assignClaim(selectedClaim._id || selectedClaim.id, reassignProcessorId);
      toast.success('Claim reassigned successfully');
      setShowReassignModal(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Reassignment failed');
    } finally {
      setSubmitting(false);
    }
  };

  const highPriority = escalations.filter(c => c.priority === 'high' || c.slaBreached).length;
  const slaBreach = escalations.filter(c => c.slaBreached).length;

  return (
    <div className="space-y-6 animate-fade-in" style={{ animation: 'fadeUp 0.5s ease-out' }}>
      <PageHeader
        title="Escalations"
        description="Review and resolve escalated claims requiring managerial attention"
        actions={
          <Button variant="ghost" size="sm" onClick={fetchData} disabled={loading}>
            <HiRefresh className={cn('w-4 h-4', loading && 'animate-spin')} />
            Refresh
          </Button>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
        ) : (
          <>
            <StatCard title="Total Escalations" value={escalations.length} icon={HiShieldExclamation} subtitle="Pending resolution" />
            <StatCard title="High Priority" value={highPriority} icon={HiExclamation} subtitle="Immediate action" className={highPriority > 0 ? 'border-rose-500/20' : ''} />
            <StatCard title="SLA Breached" value={slaBreach} icon={HiClock} subtitle="Overdue claims" className={slaBreach > 0 ? 'border-amber-500/20' : ''} />
            <StatCard title="Resolved Today" value={0} icon={HiCheckCircle} subtitle="Closed escalations" />
          </>
        )}
      </div>

      {/* Search */}
      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Search by claim number, patient, hospital, or reason..."
        className="max-w-lg"
      />

      {/* Escalation Cards */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="glass p-5 space-y-3">
              <Skeleton className="h-5 w-1/3" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={HiShieldExclamation}
          title="No escalations"
          description={search ? 'No escalations match your search' : 'All escalations have been resolved'}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map(claim => {
            const claimId = claim._id || claim.id;
            const isExpanded = expandedId === claimId;
            const priority = claim.priority || (claim.slaBreached ? 'high' : 'medium');
            const pConfig = PRIORITY_CONFIG[priority] || PRIORITY_CONFIG.medium;
            const PriorityIcon = pConfig.icon;

            return (
              <div
                key={claimId}
                className={cn(
                  'glass-card overflow-hidden transition-all duration-300',
                  priority === 'high' ? 'border-l-2 border-l-rose-500' : priority === 'medium' ? 'border-l-2 border-l-amber-500' : 'border-l-2 border-l-blue-500',
                  isExpanded && 'border-accent-teal/20',
                  claim.slaBreached && 'border-rose-500/20'
                )}
              >
                {/* Header row */}
                <div
                  className="flex items-center gap-4 p-4 cursor-pointer hover:bg-dark-800/30 transition-colors"
                  onClick={() => handleExpand(claim)}
                >
                  <div className={cn('p-2 rounded-lg', `bg-${pConfig.variant === 'rose' ? 'rose' : pConfig.variant === 'amber' ? 'amber' : 'blue'}-500/20`)}>
                    <PriorityIcon className={cn('w-5 h-5', `text-${pConfig.variant === 'rose' ? 'rose' : pConfig.variant === 'amber' ? 'amber' : 'blue'}-400`)} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-mono font-semibold text-accent-teal">{claim.claimNumber}</span>
                      <StatusBadge status={claim.status} />
                      <Badge variant={pConfig.variant}>{pConfig.label}</Badge>
                      {claim.slaBreached && <Badge variant="rose">SLA Breached</Badge>}
                    </div>
                    <p className="text-xs text-dark-400 mt-1 truncate">
                      {claim.patient?.name || claim.patientName || 'Patient'} &bull;{' '}
                      {claim.hospital?.name || claim.hospitalName || 'Hospital'} &bull;{' '}
                      {formatCurrency(claim.claimedAmount)} &bull;{' '}
                      Escalated {formatTimeAgo(claim.escalatedAt || claim.updatedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Button variant="outline" size="sm" onClick={(e) => openReassign(claim, e)}>
                      Reassign
                    </Button>
                    <Button variant="warning" size="sm" onClick={(e) => openOverride(claim, e)}>
                      <HiLightningBolt className="w-3.5 h-3.5" />
                      Override
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/manager/claims/${claimId}`);
                      }}
                    >
                      <HiArrowRight className="w-4 h-4" />
                    </Button>
                    {isExpanded ? (
                      <HiChevronUp className="w-5 h-5 text-dark-400" />
                    ) : (
                      <HiChevronDown className="w-5 h-5 text-dark-400" />
                    )}
                  </div>
                </div>

                {/* Expanded detail */}
                {isExpanded && (
                  <div className="px-4 pb-4 border-t border-dark-700/50 animate-fade-in">
                    {detailLoading ? (
                      <div className="py-4 space-y-3">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-2/3" />
                        <Skeleton className="h-4 w-1/2" />
                      </div>
                    ) : (
                      <div className="pt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-3">
                          <h4 className="text-xs font-semibold text-dark-400 uppercase tracking-wider">Escalation Details</h4>
                          <div className="space-y-2">
                            <div>
                              <span className="text-xs text-dark-500">Reason</span>
                              <p className="text-sm text-dark-200">{expandedDetail?.escalationReason || claim.escalationReason || 'No reason provided'}</p>
                            </div>
                            <div>
                              <span className="text-xs text-dark-500">Escalated By</span>
                              <p className="text-sm text-dark-200">{expandedDetail?.escalatedBy?.name || claim.escalatedBy?.name || '-'}</p>
                            </div>
                            <div>
                              <span className="text-xs text-dark-500">Phase</span>
                              <p className="text-sm text-dark-200">{expandedDetail?.phase || claim.phase || '-'}</p>
                            </div>
                          </div>
                        </div>
                        <div className="space-y-3">
                          <h4 className="text-xs font-semibold text-dark-400 uppercase tracking-wider">Claim Info</h4>
                          <div className="space-y-2">
                            <div>
                              <span className="text-xs text-dark-500">Insurer</span>
                              <p className="text-sm text-dark-200">{expandedDetail?.insurer?.name || claim.insurer?.name || '-'}</p>
                            </div>
                            <div>
                              <span className="text-xs text-dark-500">Diagnosis</span>
                              <p className="text-sm text-dark-200">{expandedDetail?.diagnosis || claim.diagnosis || '-'}</p>
                            </div>
                            <div>
                              <span className="text-xs text-dark-500">Claimed Amount</span>
                              <p className="text-sm font-semibold text-dark-100">{formatCurrency(expandedDetail?.claimedAmount || claim.claimedAmount)}</p>
                            </div>
                          </div>
                        </div>
                        <div className="space-y-3">
                          <h4 className="text-xs font-semibold text-dark-400 uppercase tracking-wider">AI Analysis</h4>
                          <div className="space-y-2">
                            <div>
                              <span className="text-xs text-dark-500">AI Recommendation</span>
                              <p className="text-sm text-dark-200">{expandedDetail?.aiRecommendation || claim.aiRecommendation || '-'}</p>
                            </div>
                            <div>
                              <span className="text-xs text-dark-500">Fraud Score</span>
                              <p className={cn(
                                'text-sm font-semibold',
                                (expandedDetail?.fraudScore || 0) > 70 ? 'text-rose-400' :
                                (expandedDetail?.fraudScore || 0) > 40 ? 'text-amber-400' : 'text-emerald-400'
                              )}>
                                {expandedDetail?.fraudScore != null ? `${expandedDetail.fraudScore}/100` : '-'}
                              </p>
                            </div>
                            <div>
                              <span className="text-xs text-dark-500">Processor</span>
                              <p className="text-sm text-dark-200">{expandedDetail?.assignedTo?.name || claim.assignedTo?.name || 'Unassigned'}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Override Modal */}
      <Modal
        open={showOverrideModal}
        onClose={() => setShowOverrideModal(false)}
        title="Manager Override Decision"
        description={`Override claim ${selectedClaim?.claimNumber || ''}`}
        size="md"
      >
        <div className="space-y-4">
          <Select
            label="Decision"
            options={[
              { value: 'approved', label: 'Approve' },
              { value: 'rejected', label: 'Reject' },
            ]}
            value={overrideForm.decision}
            onChange={(e) => setOverrideForm(prev => ({ ...prev, decision: e.target.value }))}
          />
          {overrideForm.decision === 'approved' && (
            <Input
              label="Approved Amount (INR)"
              type="number"
              placeholder="Leave blank to approve full amount"
              value={overrideForm.amount}
              onChange={(e) => setOverrideForm(prev => ({ ...prev, amount: e.target.value }))}
            />
          )}
          <div className="space-y-1">
            <label className="block text-sm text-dark-400">Reason for Override</label>
            <textarea
              className="w-full px-4 py-2.5 bg-dark-800 border border-dark-600 rounded-lg text-dark-100 placeholder-dark-500 focus:outline-none focus:ring-1 focus:border-accent-teal focus:ring-accent-teal transition-colors min-h-[80px] resize-none"
              placeholder="Provide detailed reason for the override..."
              value={overrideForm.reason}
              onChange={(e) => setOverrideForm(prev => ({ ...prev, reason: e.target.value }))}
            />
          </div>
          <div className="flex justify-end gap-3 pt-3 border-t border-dark-700">
            <Button variant="secondary" onClick={() => setShowOverrideModal(false)}>Cancel</Button>
            <Button
              variant={overrideForm.decision === 'approved' ? 'success' : 'danger'}
              onClick={handleOverride}
              disabled={submitting}
            >
              {submitting ? 'Processing...' : `${overrideForm.decision === 'approved' ? 'Approve' : 'Reject'} Claim`}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Reassign Modal */}
      <Modal
        open={showReassignModal}
        onClose={() => setShowReassignModal(false)}
        title="Reassign Claim"
        description={`Reassign ${selectedClaim?.claimNumber || ''} to a processor`}
        size="sm"
      >
        <div className="space-y-4">
          <Select
            label="Assign to Processor"
            placeholder="Select a processor"
            options={processors.map(p => ({
              value: p._id || p.id,
              label: `${p.name} (${p.email})`,
            }))}
            value={reassignProcessorId}
            onChange={(e) => setReassignProcessorId(e.target.value)}
          />
          <div className="flex justify-end gap-3 pt-3 border-t border-dark-700">
            <Button variant="secondary" onClick={() => setShowReassignModal(false)}>Cancel</Button>
            <Button onClick={handleReassign} disabled={submitting || !reassignProcessorId}>
              {submitting ? 'Reassigning...' : 'Reassign'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
