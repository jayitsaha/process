import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { HiLightningBolt } from 'react-icons/hi';
import {
  getClaimById,
  getActivities,
  makeDecision,
  raiseQuery,
  escalateClaim,
} from '../../api/claims';
import useClaimSocket from '../../hooks/useClaimSocket';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/Tabs';
import Skeleton from '../../components/ui/Skeleton';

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
import ActionBar from '../../components/processor/ActionBar';
import DecisionDialog from '../../components/processor/DecisionDialog';
import QueryDialog from '../../components/processor/QueryDialog';
import EscalationDialog from '../../components/processor/EscalationDialog';
import AIAssistantPanel from '../../components/processor/AIAssistantPanel';

export default function ClaimReviewPage() {
  const { claimId } = useParams();

  // ── State ────────────────────────────────────────────────────
  const [claim, setClaim] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('policy');
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [showDocViewer, setShowDocViewer] = useState(false);

  // Dialogs
  const [decisionDialog, setDecisionDialog] = useState({ open: false, type: 'approve' });
  const [queryDialog, setQueryDialog] = useState(false);
  const [escalationDialog, setEscalationDialog] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);

  // ── Fetch Data ───────────────────────────────────────────────
  const fetchClaim = useCallback(async () => {
    try {
      const res = await getClaimById(claimId);
      const claimData = res.data || res;
      // API returns { claim, documents } — unwrap if nested
      if (claimData.claim) {
        setClaim({ ...claimData.claim, documents: claimData.documents || [] });
      } else {
        setClaim(claimData);
      }
    } catch (err) {
      toast.error('Failed to load claim');
      console.error(err);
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

  // ── Socket ───────────────────────────────────────────────────
  useClaimSocket(claimId, {
    onClaimUpdated: (data) => {
      setClaim(prev => ({ ...prev, ...data }));
      toast.success('Claim updated');
    },
    onStatusChanged: (data) => {
      setClaim(prev => ({ ...prev, status: data.status }));
    },
    onCommentAdded: () => {
      fetchActivities();
    },
    onAIComplete: () => {
      fetchClaim();
      toast.success('AI processing complete');
    },
  });

  // ── Handlers ─────────────────────────────────────────────────
  const handleDecision = async (decision) => {
    setActionLoading(true);
    try {
      await makeDecision(claimId, decision);
      toast.success(decision.action === 'rejected' ? 'Claim rejected' : 'Claim approved');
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
      toast.success('Query raised successfully');
      setQueryDialog(false);
      fetchClaim();
      fetchActivities();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to raise query');
    } finally {
      setActionLoading(false);
    }
  };

  const handleEscalation = async (data) => {
    setActionLoading(true);
    try {
      await escalateClaim(claimId, data);
      toast.success('Claim escalated to manager');
      setEscalationDialog(false);
      fetchClaim();
      fetchActivities();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to escalate');
    } finally {
      setActionLoading(false);
    }
  };

  const handleComment = async (text) => {
    try {
      await addComment(claimId, text);
      toast.success('Comment added');
      fetchActivities();
    } catch (err) {
      toast.error('Failed to add comment');
    }
  };

  // ── Derived Data ─────────────────────────────────────────────
  const aiResults = claim?.aiResults || {};
  // Fall back to claim's own patient/clinical/financial data if OCR extractedData is empty
  const ocrData = aiResults.omniOcr?.extractedData
    || (claim?.patientInfo || claim?.clinicalInfo || claim?.financialInfo ? {
        patientInfo: claim.patientInfo,
        clinicalInfo: claim.clinicalInfo,
        financialInfo: claim.financialInfo,
      } : null);
  const ocrStatus = aiResults.omniOcr?.status;
  const docCompleteData = aiResults.docComplete || null;
  const policyData = aiResults.policyBrain || null;
  const fraudData = aiResults.fraudShield || null;
  // Settlement data from PolicyBrain, or fall back to claim's financial line items
  const settlementBreakdown = policyData?.settlementBreakdown || [];
  const financialLineItems = claim?.financialInfo?.lineItems || [];
  const settlementData = settlementBreakdown.length > 0 ? {
    lineItems: settlementBreakdown,
    totalClaimed: settlementBreakdown.reduce((s, i) => s + (i.claimed || 0), 0),
    totalAllowed: settlementBreakdown.reduce((s, i) => s + (i.allowed || 0), 0),
    recommendedAmount: policyData?.recommendedAmount,
    coPayApplicable: policyData?.coPayApplicable,
  } : financialLineItems.length > 0 ? {
    lineItems: financialLineItems.map(li => ({
      lineItem: li.description,
      claimed: li.amount,
      allowed: li.approvedAmount || li.amount,
      reason: li.remarks || 'Pending review',
    })),
    totalClaimed: financialLineItems.reduce((s, i) => s + (i.amount || 0), 0),
    totalAllowed: financialLineItems.reduce((s, i) => s + (i.approvedAmount || i.amount || 0), 0),
  } : null;
  const summaryData = typeof aiResults.summary === 'string' ? aiResults.summary : null;
  const documents = claim?.documents || [];

  // AI recommendation banner data
  const recommendedAmount = aiResults.recommendation?.amount || policyData?.recommendedAmount || claim?.financialInfo?.estimatedAmount || claim?.financialInfo?.claimedAmount || 0;
  const recommendation = {
    verdict: aiResults.recommendation?.action || policyData?.verdict,
    approvedAmount: recommendedAmount,
    summary: aiResults.recommendation?.reasoning || policyData?.reasoning,
    confidence: aiResults.omniOcr?.confidence ? Math.round(aiResults.omniOcr.confidence * 100) / 100 : null,
  };

  // ── Loading State ────────────────────────────────────────────
  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-20 w-full" />
        <div className="grid grid-cols-5 gap-4">
          <div className="col-span-2 space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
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
    <div className="space-y-4 pb-24" style={{ animation: 'fadeUp 0.4s ease-out' }}>
      {/* Header Bar */}
      <div className="scan-overlay">
        <ClaimReviewHeader claim={claim} />
      </div>

      {/* AI Recommendation Banner */}
      <AIRecommendationBanner aiResult={recommendation} />

      {/* Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Left Column - Documents (40% = 2/5) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-1 h-5 bg-gradient-to-b from-accent-teal to-transparent rounded-full" />
            <h3 className="text-xs font-semibold text-dark-300 uppercase tracking-wider">Documents</h3>
          </div>
          <div className="glass p-4 h-[calc(100vh-380px)] min-h-[400px] overflow-hidden">
            {showDocViewer ? (
              <DocumentViewer
                document={selectedDoc}
                onClose={() => setShowDocViewer(false)}
              />
            ) : (
              <DocumentPanel
                documents={documents}
                phase={claim?.phase}
                onViewDocument={(doc) => {
                  setSelectedDoc(doc);
                  setShowDocViewer(true);
                }}
              />
            )}
          </div>
        </div>

        {/* Right Column - AI Results Tabs (60% = 3/5) */}
        <div className="lg:col-span-3">
          <div className="glass-card scan-overlay p-4">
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
      <div className="glass-panel rounded-xl p-4">
        <ActivityTimeline activities={activities} loading={false} />
      </div>

      {/* Fixed Bottom Action Bar */}
      <ActionBar
        claim={claim}
        loading={actionLoading}
        onApprove={() => setDecisionDialog({ open: true, type: 'approve' })}
        onAdjust={() => setDecisionDialog({ open: true, type: 'adjust' })}
        onReject={() => setDecisionDialog({ open: true, type: 'reject' })}
        onQuery={() => setQueryDialog(true)}
        onEscalate={() => setEscalationDialog(true)}
        onComment={handleComment}
      />

      {/* AI Assistant FAB */}
      <button
        onClick={() => setAssistantOpen(true)}
        className="fixed bottom-20 right-6 z-30 w-12 h-12 rounded-full bg-gradient-to-br from-accent-violet to-violet-700 text-white shadow-lg shadow-violet-500/25 hover:shadow-violet-500/40 hover:scale-105 transition-all duration-200 flex items-center justify-center group"
      >
        <HiLightningBolt className="w-5 h-5 group-hover:scale-110 transition-transform" />
      </button>

      {/* Dialogs */}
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

      {/* AI Assistant Slide-out Panel */}
      <AIAssistantPanel
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        claimId={claimId}
      />
    </div>
  );
}
