import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import PageHeader from '../../components/layout/PageHeader';
import Card, { CardHeader, CardTitle, CardDescription } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import StatusBadge from '../../components/ui/StatusBadge';
import Skeleton, { SkeletonCard } from '../../components/ui/Skeleton';
import { cn } from '../../lib/utils';
import { PHASE_LABELS } from '../../lib/constants';
import {
  HiArrowLeft, HiUser, HiOfficeBuilding, HiDocumentText,
  HiCurrencyRupee, HiCalendar, HiCheckCircle, HiXCircle,
  HiClipboardList, HiShieldCheck, HiDownload, HiExternalLink,
  HiInformationCircle, HiClock, HiBeaker
} from 'react-icons/hi';

function formatCurrency(val) {
  if (!val) return '-';
  return `INR ${Number(val).toLocaleString('en-IN')}`;
}

function formatDate(dateStr) {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function InfoRow({ label, value, icon: Icon, className }) {
  return (
    <div className={cn('flex items-start gap-3 py-2.5', className)}>
      {Icon && <Icon className="w-4 h-4 text-dark-500 mt-0.5 flex-shrink-0" />}
      <div className="min-w-0">
        <p className="text-xs text-dark-500">{label}</p>
        <p className="text-sm text-dark-200 mt-0.5">{value || '-'}</p>
      </div>
    </div>
  );
}

function PolicyBrainVerdict({ verdict }) {
  if (!verdict) return null;

  const isApproved = verdict.decision === 'approved' || verdict.recommendation === 'approve';
  const isRejected = verdict.decision === 'rejected' || verdict.recommendation === 'reject';

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <div className={cn(
            'p-2 rounded-lg',
            isApproved ? 'bg-emerald-500/10' : isRejected ? 'bg-rose-500/10' : 'bg-amber-500/10'
          )}>
            <HiShieldCheck className={cn(
              'w-5 h-5',
              isApproved ? 'text-emerald-400' : isRejected ? 'text-rose-400' : 'text-amber-400'
            )} />
          </div>
          <div>
            <CardTitle>PolicyBrain AI Verdict</CardTitle>
            <CardDescription>Automated policy rule check result</CardDescription>
          </div>
        </div>
      </CardHeader>

      <div className="space-y-4">
        {/* Overall Decision */}
        <div className="flex items-center gap-3 p-4 rounded-xl bg-dark-800/50 border border-dark-700">
          {isApproved
            ? <HiCheckCircle className="w-6 h-6 text-emerald-400 flex-shrink-0" />
            : isRejected
            ? <HiXCircle className="w-6 h-6 text-rose-400 flex-shrink-0" />
            : <HiClock className="w-6 h-6 text-amber-400 flex-shrink-0" />
          }
          <div>
            <p className={cn(
              'text-base font-semibold capitalize',
              isApproved ? 'text-emerald-400' : isRejected ? 'text-rose-400' : 'text-amber-400'
            )}>
              {verdict.decision || verdict.recommendation || 'Pending Review'}
            </p>
            {verdict.confidence && (
              <p className="text-xs text-dark-400">Confidence: {Math.round(verdict.confidence * 100)}%</p>
            )}
          </div>
        </div>

        {/* Reasoning */}
        {verdict.reasoning && (
          <div>
            <h4 className="text-xs text-dark-500 uppercase mb-2">Reasoning</h4>
            <p className="text-sm text-dark-300 leading-relaxed">{verdict.reasoning}</p>
          </div>
        )}

        {/* Rule checks */}
        {verdict.ruleChecks && verdict.ruleChecks.length > 0 && (
          <div>
            <h4 className="text-xs text-dark-500 uppercase mb-2">Rule Checks</h4>
            <div className="space-y-2">
              {verdict.ruleChecks.map((check, i) => (
                <div key={i} className="flex items-start gap-2 p-3 rounded-lg bg-dark-800/30">
                  {check.passed
                    ? <HiCheckCircle className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                    : <HiXCircle className="w-4 h-4 text-rose-400 mt-0.5 flex-shrink-0" />
                  }
                  <div>
                    <p className="text-sm text-dark-200">{check.rule || check.name}</p>
                    {check.reason && <p className="text-xs text-dark-400 mt-0.5">{check.reason}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Suggested Amount */}
        {verdict.suggestedAmount && (
          <div className="flex items-center justify-between p-3 rounded-lg bg-dark-800/50">
            <span className="text-sm text-dark-400">Suggested Approved Amount</span>
            <span className="text-sm font-semibold text-emerald-400">
              {formatCurrency(verdict.suggestedAmount)}
            </span>
          </div>
        )}
      </div>
    </Card>
  );
}

export default function InsurerClaimDetailPage() {
  const { claimId } = useParams();
  const navigate = useNavigate();
  const [claim, setClaim] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchClaim() {
      try {
        const res = await fetch(`/api/claims/${claimId}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('claimflow_token')}` },
        });
        if (!res.ok) throw new Error('Failed to fetch');
        const data = await res.json();
        const claimData = data.data || data;
        setClaim(claimData.claim ? { ...claimData.claim, documents: claimData.documents || [] } : claimData);
      } catch (err) {
        toast.error('Failed to load claim details');
        navigate('/insurer/claims');
      } finally {
        setLoading(false);
      }
    }
    fetchClaim();
  }, [claimId, navigate]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10 rounded-lg" />
          <Skeleton className="h-8 w-64" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <SkeletonCard />
            <SkeletonCard />
          </div>
          <div className="space-y-6">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        </div>
      </div>
    );
  }

  if (!claim) return null;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-4">
          <button
            onClick={() => navigate('/insurer/claims')}
            className="p-2 rounded-lg hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors mt-0.5"
          >
            <HiArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-dark-100">
                {claim.claimNumber || `Claim ${claimId.slice(-6)}`}
              </h1>
              <StatusBadge status={claim.status} />
              <Badge variant={claim.phase === 'pre_auth' ? 'blue' : 'violet'}>
                {PHASE_LABELS[claim.phase] || claim.phase || '-'}
              </Badge>
            </div>
            <p className="text-sm text-dark-400 mt-1">
              Submitted {formatDate(claim.createdAt || claim.submittedAt)}
            </p>
          </div>
        </div>
        <Button variant="secondary">
          <HiDownload className="w-4 h-4" />
          Download Report
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column - Main info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Patient Information */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <HiUser className="w-5 h-5 text-accent-teal" />
                <CardTitle>Patient Information</CardTitle>
              </div>
            </CardHeader>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 divide-y sm:divide-y-0 divide-dark-700">
              <div className="space-y-1">
                <InfoRow label="Patient Name" value={claim.patientName || claim.patient?.name} icon={HiUser} />
                <InfoRow label="Age / Gender" value={`${claim.patientAge || claim.patient?.age || '-'} / ${claim.patientGender || claim.patient?.gender || '-'}`} />
                <InfoRow label="Policy Number" value={claim.policyNumber || claim.policy?.number} icon={HiDocumentText} />
                <InfoRow label="Employee ID" value={claim.employeeId || claim.patient?.employeeId} icon={HiClipboardList} />
              </div>
              <div className="space-y-1 pt-2 sm:pt-0">
                <InfoRow label="Sum Insured" value={formatCurrency(claim.sumInsured)} icon={HiCurrencyRupee} />
                <InfoRow label="Relation" value={claim.relation || claim.patient?.relation || 'Self'} />
                <InfoRow label="Contact" value={claim.patientPhone || claim.patient?.phone} />
                <InfoRow label="Member Since" value={formatDate(claim.memberSince || claim.patient?.enrollmentDate)} icon={HiCalendar} />
              </div>
            </div>
          </Card>

          {/* Clinical Information */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <HiBeaker className="w-5 h-5 text-accent-teal" />
                <CardTitle>Clinical Information</CardTitle>
              </div>
            </CardHeader>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6">
              <div className="space-y-1">
                <InfoRow label="Diagnosis" value={claim.diagnosis || claim.clinicalInfo?.diagnosis} />
                <InfoRow label="Procedure" value={claim.procedure || claim.clinicalInfo?.procedure} />
                <InfoRow label="ICD Code" value={claim.icdCode || claim.clinicalInfo?.icdCode} />
                <InfoRow label="Treating Doctor" value={claim.doctorName || claim.clinicalInfo?.doctor} />
              </div>
              <div className="space-y-1">
                <InfoRow label="Admission Date" value={formatDate(claim.admissionDate || claim.clinicalInfo?.admissionDate)} icon={HiCalendar} />
                <InfoRow label="Discharge Date" value={formatDate(claim.dischargeDate || claim.clinicalInfo?.dischargeDate)} icon={HiCalendar} />
                <InfoRow label="Room Type" value={claim.roomType || claim.clinicalInfo?.roomType} />
                <InfoRow label="Length of Stay" value={claim.lengthOfStay ? `${claim.lengthOfStay} days` : '-'} icon={HiClock} />
              </div>
            </div>
          </Card>

          {/* PolicyBrain Verdict */}
          <PolicyBrainVerdict verdict={claim.policyBrainVerdict || claim.aiVerdict || claim.policyVerdict} />
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* Financial Summary */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <HiCurrencyRupee className="w-5 h-5 text-accent-teal" />
                <CardTitle>Financial Summary</CardTitle>
              </div>
            </CardHeader>
            <div className="space-y-3">
              <div className="flex items-center justify-between py-2 border-b border-dark-700">
                <span className="text-sm text-dark-400">Claimed Amount</span>
                <span className="text-sm font-semibold text-dark-200">
                  {formatCurrency(claim.claimedAmount || claim.amount)}
                </span>
              </div>
              {claim.approvedAmount && (
                <div className="flex items-center justify-between py-2 border-b border-dark-700">
                  <span className="text-sm text-dark-400">Approved Amount</span>
                  <span className="text-sm font-semibold text-emerald-400">
                    {formatCurrency(claim.approvedAmount)}
                  </span>
                </div>
              )}
              {claim.deductions && (
                <div className="flex items-center justify-between py-2 border-b border-dark-700">
                  <span className="text-sm text-dark-400">Deductions</span>
                  <span className="text-sm font-semibold text-rose-400">
                    -{formatCurrency(claim.deductions)}
                  </span>
                </div>
              )}
              {claim.copay && (
                <div className="flex items-center justify-between py-2 border-b border-dark-700">
                  <span className="text-sm text-dark-400">Co-pay</span>
                  <span className="text-sm font-semibold text-amber-400">
                    {formatCurrency(claim.copay)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between py-2 bg-dark-800/50 rounded-lg px-3 -mx-1">
                <span className="text-sm font-medium text-dark-300">Net Payable</span>
                <span className="text-base font-bold text-accent-teal">
                  {formatCurrency(claim.netPayable || claim.approvedAmount || claim.claimedAmount || claim.amount)}
                </span>
              </div>
            </div>
          </Card>

          {/* Hospital Info */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <HiOfficeBuilding className="w-5 h-5 text-accent-teal" />
                <CardTitle>Hospital</CardTitle>
              </div>
            </CardHeader>
            <div className="space-y-1">
              <InfoRow label="Hospital Name" value={claim.hospitalName || claim.hospital?.name} />
              <InfoRow label="City" value={claim.hospitalCity || claim.hospital?.city} />
              <InfoRow label="ROHINI ID" value={claim.rohiniId || claim.hospital?.rohiniId} />
            </div>
          </Card>

          {/* Documents */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <HiDocumentText className="w-5 h-5 text-accent-teal" />
                <CardTitle>Documents</CardTitle>
              </div>
            </CardHeader>
            {(claim.documents || claim.files || []).length === 0 ? (
              <p className="text-sm text-dark-500">No documents attached</p>
            ) : (
              <div className="space-y-2">
                {(claim.documents || claim.files || []).map((doc, i) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-dark-800/50 hover:bg-dark-800 transition-colors group">
                    <div className="flex items-center gap-3 min-w-0">
                      <HiDocumentText className="w-5 h-5 text-dark-400 flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm text-dark-200 truncate">
                          {doc.name || doc.fileName || doc.originalName || `Document ${i + 1}`}
                        </p>
                        <p className="text-xs text-dark-500 capitalize">
                          {doc.type || doc.category || 'General'}
                        </p>
                      </div>
                    </div>
                    {doc.url && (
                      <a
                        href={doc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-lg hover:bg-dark-700 text-dark-400 hover:text-accent-teal transition-colors opacity-0 group-hover:opacity-100"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <HiExternalLink className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Decision Info */}
          {(claim.decision || claim.finalDecision) && (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <HiCheckCircle className="w-5 h-5 text-accent-teal" />
                  <CardTitle>Decision</CardTitle>
                </div>
              </CardHeader>
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-dark-400">Status:</span>
                  <StatusBadge status={claim.status} />
                </div>
                {(claim.decision?.reason || claim.finalDecision?.reason || claim.rejectionReason) && (
                  <div>
                    <p className="text-xs text-dark-500 mb-1">Reason</p>
                    <p className="text-sm text-dark-300 leading-relaxed">
                      {claim.decision?.reason || claim.finalDecision?.reason || claim.rejectionReason}
                    </p>
                  </div>
                )}
                {(claim.decision?.date || claim.finalDecision?.date || claim.decisionDate) && (
                  <div className="flex items-center gap-1.5 text-xs text-dark-500">
                    <HiClock className="w-3.5 h-3.5" />
                    Decision on: {formatDate(claim.decision?.date || claim.finalDecision?.date || claim.decisionDate)}
                  </div>
                )}
              </div>
            </Card>
          )}

          {/* Timeline */}
          {claim.timeline && claim.timeline.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <HiClock className="w-5 h-5 text-accent-teal" />
                  <CardTitle>Timeline</CardTitle>
                </div>
              </CardHeader>
              <div className="space-y-0">
                {claim.timeline.map((event, i) => (
                  <div key={i} className="relative flex gap-3 pb-4 last:pb-0">
                    {i < claim.timeline.length - 1 && (
                      <div className="absolute left-[0.6875rem] top-6 w-0.5 h-[calc(100%-0.5rem)] bg-dark-700" />
                    )}
                    <div className={cn(
                      'w-3.5 h-3.5 rounded-full flex-shrink-0 mt-0.5 border-2',
                      i === 0 ? 'bg-accent-teal border-accent-teal' : 'bg-dark-800 border-dark-600'
                    )} />
                    <div className="min-w-0">
                      <p className="text-sm text-dark-200">{event.action || event.description}</p>
                      <p className="text-xs text-dark-500 mt-0.5">{formatDate(event.timestamp || event.date)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
