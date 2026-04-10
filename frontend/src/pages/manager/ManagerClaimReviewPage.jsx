import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  HiArrowLeft, HiLightningBolt, HiShieldExclamation,
  HiSwitchHorizontal, HiCheckCircle, HiXCircle,
} from 'react-icons/hi';
import {
  getClaimById, getActivities, overrideClaim, reassignClaim,
  makeDecision, raiseQuery, escalateClaim,
} from '../../api/claims';
import useClaimSocket from '../../hooks/useClaimSocket';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/Tabs';
import Skeleton from '../../components/ui/Skeleton';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import StatusBadge from '../../components/ui/StatusBadge';
import SLATimer from '../../components/ui/SLATimer';

import ClaimReviewHeader from '../../components/processor/ClaimReviewHeader';
import AIRecommendationBanner from '../../components/processor/AIRecommendationBanner';
import DocumentPanel from '../../components/processor/DocumentPanel';
import DocumentViewer from '../../components/processor/DocumentViewer';
import OmniOCRResults from '../../components/processor/OmniOCRResults';
import PolicyBrainResults from '../../components/processor/PolicyBrainResults';
import FraudShieldResults from '../../components/processor/FraudShieldResults';
import SettlementBreakdown from '../../components/processor/SettlementBreakdown';
import ClaimSummary from '../../components/processor/ClaimSummary';
import ActivityTimeline from '../../components/processor/ActivityTimeline';
import AIAssistantPanel from '../../components/processor/AIAssistantPanel';
import DecisionDialog from '../../components/processor/DecisionDialog';
import QueryDialog from '../../components/processor/QueryDialog';
import EscalationDialog from '../../components/processor/EscalationDialog';

import OverrideDialog from '../../components/manager/OverrideDialog';
import ReassignDialog from '../../components/manager/ReassignDialog';
import { formatCurrency, formatDateTime } from '../../lib/formatters';
import { PHASE_LABELS } from '../../lib/constants';

export default function ManagerClaimReviewPage() {
  const { claimId } = useParams();
  const navigate = useNavigate();

  const [claim, setClaim] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('ocr');
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [showDocViewer, setShowDocViewer] = useState(false);

  // Dialogs
  const [overrideOpen, setOverrideOpen] = useState(false);
  const [reassignOpen, setReassignOpen] = useState(false);
  const [decisionDialog, setDecisionDialog] = useState({ open: false, type: 'approve' });
  const [queryDialog, setQueryDialog] = useState(false);
  const [escalationDialog, setEscalationDialog] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);

  // Fetch
  const fetchClaim = useCallback(async () => {
    try {
      const res = await getClaimById(claimId);
      const claimData = res.data || res;
      if (claimData.claim) {
        setClaim({ ...claimData.claim, documents: claimData.documents || [] });
      } else {
        setClaim(claimData);
      }
    } catch (err) {
      toast.error('Failed to load claim');
    }
  }, [claimId]);

  const fetchActivities = useCallback(async () => {
    try {
      const res = await getActivities(claimId);
      setActivities(res.data || res.activities || res || []);
    } catch (err) {
      console.error('Failed to load activities:', err);
    }
  }, [claimId]);

  useEffect(() => {
    const loadAll = async () => {
      setLoading(true);
      await Promise.allSettled([fetchClaim(), fetchActivities()]);
      setLoading(false);
    };
    loadAll();
  }, [fetchClaim, fetchActivities]);

  // Socket
  useClaimSocket(claimId, {
    onClaimUpdated: (data) => { setClaim(prev => ({ ...prev, ...data })); toast.success('Claim updated'); },
    onStatusChanged: (data) => { setClaim(prev => ({ ...prev, status: data.status })); },
    onCommentAdded: () => fetchActivities(),
    onAIComplete: () => { fetchClaim(); toast.success('AI processing complete'); },
  });

  // Handlers
  const handleOverride = async (data) => {
    setActionLoading(true);
    try {
      await overrideClaim(claimId, data);
      toast.success(`Claim overridden: ${data.type}`);
      setOverrideOpen(false);
      fetchClaim();
      fetchActivities();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to override');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReassign = async (processorId) => {
    setActionLoading(true);
    try {
      await reassignClaim(claimId, processorId);
      toast.success('Claim reassigned');
      setReassignOpen(false);
      fetchClaim();
      fetchActivities();
    } catch (err) {
      toast.error('Failed to reassign');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDecision = async (decision) => {
    setActionLoading(true);
    try {
      await makeDecision(claimId, decision);
      toast.success(decision.type === 'reject' ? 'Claim rejected' : 'Claim approved');
      setDecisionDialog({ open: false, type: 'approve' });
      fetchClaim();
      fetchActivities();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit decision');
    } finally {
      setActionLoading(false);
    }
  };

  const handleQuery = async (query) => {
    setActionLoading(true);
    try {
      await raiseQuery(claimId, query);
      toast.success('Query raised');
      setQueryDialog(false);
      fetchClaim();
      fetchActivities();
    } catch (err) {
      toast.error('Failed to raise query');
    } finally {
      setActionLoading(false);
    }
  };

  const handleEscalation = async (data) => {
    setActionLoading(true);
    try {
      await escalateClaim(claimId, data);
      toast.success('Claim escalated');
      setEscalationDialog(false);
      fetchClaim();
      fetchActivities();
    } catch (err) {
      toast.error('Failed to escalate');
    } finally {
      setActionLoading(false);
    }
  };

  // Derived data
  const aiResult = claim?.aiResult || claim?.ai || {};
  const ocrData = aiResult.ocr || aiResult.ocrResults || null;
  const policyData = aiResult.policy || aiResult.policyResults || null;
  const fraudData = aiResult.fraud || aiResult.fraudResults || null;
  const settlementData = aiResult.settlement || aiResult.settlementResults || null;
  const summaryData = aiResult.summary || aiResult.summaryText || null;
  const documents = claim?.documents || [];

  const recommendation = {
    verdict: aiResult.verdict || aiResult.decision || policyData?.verdict,
    approvedAmount: aiResult.approvedAmount || settlementData?.netPayable || settlementData?.totalAllowed,
    summary: aiResult.summary?.text || (typeof aiResult.summary === 'string' ? aiResult.summary : null) || aiResult.oneLiner,
    confidence: aiResult.confidence || aiResult.confidenceScore,
  };

  const processorRec = claim?.processorRecommendation || claim?.decision;

  // Loading
  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-32" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-20 w-full" />
        <div className="grid grid-cols-5 gap-4">
          <div className="col-span-2 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
          </div>
          <div className="col-span-3 space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (!claim) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <h2 className="text-lg font-medium text-dark-300">Claim not found</h2>
          <p className="text-sm text-dark-500 mt-1">The claim may have been deleted or you don&apos;t have access</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-28">
      {/* Back + Title */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <HiArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold text-dark-100">Manager Review</h1>
            <Badge variant="violet">Override Access</Badge>
          </div>
          <p className="text-xs text-dark-500">Full authority review with override and reassignment capabilities</p>
        </div>
      </div>

      {/* Header */}
      <ClaimReviewHeader claim={claim} />

      {/* Processor's Original Recommendation */}
      {processorRec && (
        <div className="glass p-4 border border-dark-600">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-6 h-6 rounded-full bg-indigo-500/20 flex items-center justify-center">
              <HiShieldExclamation className="w-3.5 h-3.5 text-indigo-400" />
            </div>
            <h3 className="text-sm font-medium text-dark-300">Processor&apos;s Recommendation</h3>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-xs text-dark-500">Decision</p>
              <Badge variant={
                processorRec.type === 'approve' || processorRec === 'approve' ? 'emerald' :
                processorRec.type === 'reject' || processorRec === 'reject' ? 'rose' : 'amber'
              }>
                {typeof processorRec === 'string' ? processorRec : processorRec.type || 'Pending'}
              </Badge>
            </div>
            {processorRec.approvedAmount && (
              <div>
                <p className="text-xs text-dark-500">Approved Amount</p>
                <p className="text-sm font-semibold text-dark-200">{formatCurrency(processorRec.approvedAmount)}</p>
              </div>
            )}
            {(claim.processor?.name || claim.processorName) && (
              <div>
                <p className="text-xs text-dark-500">Processor</p>
                <p className="text-sm text-dark-200">{claim.processor?.name || claim.processorName}</p>
              </div>
            )}
            {processorRec.decidedAt && (
              <div>
                <p className="text-xs text-dark-500">Decided At</p>
                <p className="text-xs text-dark-400">{formatDateTime(processorRec.decidedAt)}</p>
              </div>
            )}
          </div>
          {processorRec.notes && (
            <p className="text-sm text-dark-400 mt-3 p-2 bg-dark-800/50 rounded-lg">{processorRec.notes}</p>
          )}
        </div>
      )}

      {/* AI Recommendation */}
      <AIRecommendationBanner aiResult={recommendation} />

      {/* Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Left - Documents */}
        <div className="lg:col-span-2 space-y-4">
          <div className="glass p-4 h-[calc(100vh-480px)] min-h-[400px] overflow-hidden">
            {showDocViewer ? (
              <DocumentViewer
                document={selectedDoc}
                onClose={() => setShowDocViewer(false)}
              />
            ) : (
              <DocumentPanel
                documents={documents}
                onViewDocument={(doc) => {
                  setSelectedDoc(doc);
                  setShowDocViewer(true);
                }}
              />
            )}
          </div>
        </div>

        {/* Right - AI Results */}
        <div className="lg:col-span-3">
          <div className="glass p-4">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="mb-0">
                <TabsTrigger value="ocr">OmniOCR</TabsTrigger>
                <TabsTrigger value="policy">PolicyBrain</TabsTrigger>
                <TabsTrigger value="fraud">FraudShield</TabsTrigger>
                <TabsTrigger value="settlement">Settlement</TabsTrigger>
                <TabsTrigger value="summary">Summary</TabsTrigger>
              </TabsList>

              <TabsContent value="ocr">
                <OmniOCRResults data={ocrData} loading={claim.status === 'ai_processing'} />
              </TabsContent>
              <TabsContent value="policy">
                <PolicyBrainResults data={policyData} loading={claim.status === 'ai_processing'} />
              </TabsContent>
              <TabsContent value="fraud">
                <FraudShieldResults data={fraudData} loading={claim.status === 'ai_processing'} />
              </TabsContent>
              <TabsContent value="settlement">
                <SettlementBreakdown data={settlementData} loading={claim.status === 'ai_processing'} />
              </TabsContent>
              <TabsContent value="summary">
                <ClaimSummary data={summaryData} loading={claim.status === 'ai_processing'} />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>

      {/* Activity Timeline */}
      <ActivityTimeline activities={activities} loading={false} />

      {/* Fixed Bottom Manager Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-dark-900/95 backdrop-blur-xl border-t border-dark-700">
        <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
          {/* Left: Claim info */}
          <div className="flex items-center gap-4">
            <div>
              <span className="font-mono text-accent-teal text-sm font-medium">{claim.claimNumber}</span>
              <div className="flex items-center gap-2 mt-0.5">
                <StatusBadge status={claim.status} />
                <Badge variant={claim.phase === 'pre_auth' ? 'teal' : 'violet'}>
                  {PHASE_LABELS[claim.phase] || claim.phase}
                </Badge>
                <SLATimer
                  deadline={claim.slaDeadline || claim.sla?.deadline}
                  isBreached={claim.slaBreached || claim.sla?.breached}
                />
              </div>
            </div>
            <div className="h-8 w-px bg-dark-700" />
            <div>
              <p className="text-xs text-dark-500">Claimed</p>
              <p className="text-sm font-semibold text-dark-200">
                {formatCurrency(claim.claimedAmount || claim.amount)}
              </p>
            </div>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setQueryDialog(true)}
            >
              Raise Query
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setReassignOpen(true)}
            >
              <HiSwitchHorizontal className="w-4 h-4" />
              Reassign
            </Button>
            <div className="h-6 w-px bg-dark-600" />
            <Button
              variant="success"
              size="sm"
              onClick={() => setDecisionDialog({ open: true, type: 'approve' })}
            >
              <HiCheckCircle className="w-4 h-4" />
              Approve
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => setDecisionDialog({ open: true, type: 'reject' })}
            >
              <HiXCircle className="w-4 h-4" />
              Reject
            </Button>
            <Button
              variant="warning"
              size="sm"
              onClick={() => setOverrideOpen(true)}
            >
              <HiShieldExclamation className="w-4 h-4" />
              Override
            </Button>
          </div>
        </div>
      </div>

      {/* AI Assistant FAB */}
      <button
        onClick={() => setAssistantOpen(true)}
        className="fixed bottom-20 right-6 z-30 w-12 h-12 rounded-full bg-gradient-to-br from-accent-violet to-violet-700 text-white shadow-lg shadow-violet-500/25 hover:shadow-violet-500/40 hover:scale-105 transition-all duration-200 flex items-center justify-center group"
      >
        <HiLightningBolt className="w-5 h-5 group-hover:scale-110 transition-transform" />
      </button>

      {/* Dialogs */}
      <OverrideDialog
        open={overrideOpen}
        onClose={() => setOverrideOpen(false)}
        claim={claim}
        onConfirm={handleOverride}
        loading={actionLoading}
      />

      <ReassignDialog
        open={reassignOpen}
        onClose={() => setReassignOpen(false)}
        claims={[claim]}
        onConfirm={(processorId) => handleReassign(processorId)}
        loading={actionLoading}
      />

      <DecisionDialog
        open={decisionDialog.open}
        type={decisionDialog.type}
        claim={claim}
        loading={actionLoading}
        onClose={() => setDecisionDialog({ open: false, type: 'approve' })}
        onConfirm={handleDecision}
      />

      <QueryDialog
        open={queryDialog}
        claim={claim}
        loading={actionLoading}
        onClose={() => setQueryDialog(false)}
        onConfirm={handleQuery}
      />

      <EscalationDialog
        open={escalationDialog}
        claim={claim}
        loading={actionLoading}
        onClose={() => setEscalationDialog(false)}
        onConfirm={handleEscalation}
      />

      <AIAssistantPanel
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        claimId={claimId}
      />
    </div>
  );
}
