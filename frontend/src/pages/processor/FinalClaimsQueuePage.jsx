import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { createColumnHelper } from '@tanstack/react-table';
import { HiDocumentText, HiRefresh, HiFilter, HiExclamation } from 'react-icons/hi';
import { getFinalClaimsQueue } from '../../api/claims';
import PageHeader from '../../components/layout/PageHeader';
import DataTable from '../../components/ui/DataTable';
import Badge from '../../components/ui/Badge';
import StatusBadge from '../../components/ui/StatusBadge';
import Button from '../../components/ui/Button';
import Select from '../../components/ui/Select';
import Skeleton, { SkeletonTable } from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import Tooltip from '../../components/ui/Tooltip';
import { formatCurrency, formatTimeAgo } from '../../lib/formatters';
import { cn } from '../../lib/utils';

const columnHelper = createColumnHelper();

function AIVerdictBadge({ verdict }) {
  if (!verdict) return <Badge variant="gray">Pending</Badge>;
  const v = verdict.toLowerCase();
  if (v.includes('approve') || v.includes('accept')) return <Badge variant="emerald">Approve</Badge>;
  if (v.includes('reject') || v.includes('deny')) return <Badge variant="rose">Reject</Badge>;
  return <Badge variant="amber">Review</Badge>;
}

function FraudBadge({ score }) {
  if (score == null) return <Badge variant="gray">N/A</Badge>;
  if (score >= 80) return <Badge variant="rose">{score}</Badge>;
  if (score >= 60) return <Badge variant="amber">{score}</Badge>;
  if (score >= 40) return <Badge variant="orange">{score}</Badge>;
  return <Badge variant="emerald">{score}</Badge>;
}

function VarianceIndicator({ claimed, preAuthApproved }) {
  if (!claimed || !preAuthApproved) return null;
  const ratio = claimed / preAuthApproved;
  const percent = ((ratio - 1) * 100).toFixed(0);

  if (ratio > 1.5) {
    return (
      <Tooltip content={`Final claim is ${percent}% higher than pre-auth approved amount. Review carefully.`}>
        <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/25 cursor-help">
          <HiExclamation className="w-3 h-3 text-rose-400" />
          <span className="text-[10px] font-medium text-rose-400">+{percent}%</span>
        </div>
      </Tooltip>
    );
  }
  if (ratio > 1.2) {
    return (
      <Tooltip content={`Final claim is ${percent}% higher than pre-auth approved amount.`}>
        <span className="text-[10px] font-medium text-amber-400 cursor-help">+{percent}%</span>
      </Tooltip>
    );
  }
  return null;
}

export default function FinalClaimsQueuePage() {
  const navigate = useNavigate();
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  const fetchQueue = async () => {
    setLoading(true);
    try {
      const res = await getFinalClaimsQueue();
      const data = res.data || res.claims || res || [];
      setClaims(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to fetch final claims queue:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueue();
  }, []);

  const filteredClaims = useMemo(() => {
    if (!statusFilter) return claims;
    return claims.filter(c => c.status === statusFilter);
  }, [claims, statusFilter]);

  const columns = useMemo(() => [
    columnHelper.accessor('claimNumber', {
      header: 'Claim #',
      cell: (info) => (
        <span className="font-mono font-medium text-accent-teal">{info.getValue()}</span>
      ),
    }),
    columnHelper.accessor('patient.name', {
      header: 'Patient',
      cell: (info) => <span className="text-dark-200">{info.getValue() || '-'}</span>,
    }),
    columnHelper.accessor('hospital.name', {
      header: 'Hospital',
      cell: (info) => <span className="text-dark-300 truncate max-w-[150px] block">{info.getValue() || '-'}</span>,
    }),
    columnHelper.accessor('insurer.name', {
      header: 'Insurer',
      cell: (info) => <span className="text-dark-300 truncate max-w-[120px] block">{info.getValue() || '-'}</span>,
    }),
    columnHelper.accessor('claimedAmount', {
      header: 'Claimed Amount',
      cell: (info) => (
        <span className="font-mono font-medium text-dark-200">{formatCurrency(info.getValue())}</span>
      ),
    }),
    columnHelper.accessor(row => row.preAuthApprovedAmount || row.linkedPreAuth?.approvedAmount, {
      id: 'preAuthAmount',
      header: 'Pre-Auth Approved',
      cell: (info) => {
        const amount = info.getValue();
        return amount ? (
          <span className="font-mono text-dark-400">{formatCurrency(amount)}</span>
        ) : (
          <span className="text-xs text-dark-600">N/A</span>
        );
      },
    }),
    columnHelper.display({
      id: 'variance',
      header: 'Variance',
      cell: (info) => {
        const row = info.row.original;
        const preAuth = row.preAuthApprovedAmount || row.linkedPreAuth?.approvedAmount;
        return <VarianceIndicator claimed={row.claimedAmount} preAuthApproved={preAuth} />;
      },
    }),
    columnHelper.accessor(row => row.aiResult?.verdict || row.aiVerdict, {
      id: 'aiVerdict',
      header: 'AI Verdict',
      cell: (info) => <AIVerdictBadge verdict={info.getValue()} />,
    }),
    columnHelper.accessor(row => row.aiResult?.fraudScore ?? row.fraudScore, {
      id: 'fraudScore',
      header: 'Fraud',
      cell: (info) => <FraudBadge score={info.getValue()} />,
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: (info) => <StatusBadge status={info.getValue()} />,
    }),
    columnHelper.accessor('createdAt', {
      header: 'Submitted',
      cell: (info) => (
        <span className="text-xs text-dark-500">{formatTimeAgo(info.getValue())}</span>
      ),
    }),
  ], []);

  const statusOptions = [
    { value: 'ready_for_review', label: 'Ready for Review' },
    { value: 'in_review', label: 'In Review' },
    { value: 'query_raised', label: 'Query Raised' },
    { value: 'ai_processing', label: 'AI Processing' },
    { value: 'pending_docs', label: 'Pending Docs' },
  ];

  // Count variance issues
  const varianceCount = claims.filter(c => {
    const preAuth = c.preAuthApprovedAmount || c.linkedPreAuth?.approvedAmount;
    return preAuth && c.claimedAmount && c.claimedAmount / preAuth > 1.5;
  }).length;

  return (
    <div className="space-y-6" style={{ animation: 'fadeUp 0.5s ease-out' }}>
      <PageHeader
        title="Final Claims Queue"
        description="Final settlement claims for review"
        actions={
          <div className="flex items-center gap-3">
            {varianceCount > 0 && (
              <Badge variant="rose" className="flex items-center gap-1">
                <HiExclamation className="w-3 h-3" />
                {varianceCount} variance alert{varianceCount > 1 ? 's' : ''}
              </Badge>
            )}
            <Button variant="ghost" size="sm" onClick={fetchQueue} disabled={loading}>
              <HiRefresh className={cn('w-4 h-4', loading && 'animate-spin')} />
              Refresh
            </Button>
          </div>
        }
      />

      {/* Filters */}
      <div className="glass-panel flex items-center gap-3 flex-wrap p-4 rounded-xl">
        <div className="flex items-center gap-2">
          <HiFilter className="w-4 h-4 text-dark-500" />
          <span className="text-sm text-dark-400">Filter:</span>
        </div>
        <Select
          options={statusOptions}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          placeholder="All Statuses"
          className="w-48"
        />
        {statusFilter && (
          <Button variant="ghost" size="sm" onClick={() => setStatusFilter('')}>
            Clear
          </Button>
        )}
        <div className="flex-1" />
        <Badge variant="blue">{filteredClaims.length} claims</Badge>
      </div>

      {/* Table */}
      {loading ? (
        <SkeletonTable rows={8} />
      ) : filteredClaims.length === 0 ? (
        <EmptyState
          icon={HiDocumentText}
          title="No final claims"
          description={statusFilter ? 'No claims match the selected filter' : 'No final claims awaiting review'}
        />
      ) : (
        <DataTable
          columns={columns}
          data={filteredClaims}
          searchable
          searchPlaceholder="Search by claim #, patient, hospital..."
          pageSize={15}
          onRowClick={(row) => navigate(`/processor/claims/${row._id || row.id}`)}
        />
      )}
    </div>
  );
}
