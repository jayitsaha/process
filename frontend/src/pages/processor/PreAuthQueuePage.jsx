import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { createColumnHelper } from '@tanstack/react-table';
import { HiShieldCheck, HiRefresh, HiFilter } from 'react-icons/hi';
import { getPreAuthQueue } from '../../api/claims';
import PageHeader from '../../components/layout/PageHeader';
import DataTable from '../../components/ui/DataTable';
import Badge from '../../components/ui/Badge';
import StatusBadge from '../../components/ui/StatusBadge';
import SLATimer from '../../components/ui/SLATimer';
import Button from '../../components/ui/Button';
import Select from '../../components/ui/Select';
import Skeleton, { SkeletonTable } from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { formatCurrency } from '../../lib/formatters';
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

export default function PreAuthQueuePage() {
  const navigate = useNavigate();
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  const fetchQueue = async () => {
    setLoading(true);
    try {
      const res = await getPreAuthQueue();
      const data = res.data || res.claims || res || [];
      setClaims(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to fetch pre-auth queue:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQueue();
  }, []);

  // Sort by SLA urgency - nearest deadline first
  const sortedClaims = useMemo(() => {
    let filtered = [...claims];
    if (statusFilter) {
      filtered = filtered.filter(c => c.status === statusFilter);
    }
    return filtered.sort((a, b) => {
      if (!a.slaDeadline && !b.slaDeadline) return 0;
      if (!a.slaDeadline) return 1;
      if (!b.slaDeadline) return -1;
      return new Date(a.slaDeadline) - new Date(b.slaDeadline);
    });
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
      header: 'Amount',
      cell: (info) => (
        <span className="font-mono font-medium text-dark-200">{formatCurrency(info.getValue())}</span>
      ),
    }),
    columnHelper.accessor('slaDeadline', {
      header: 'SLA Timer',
      cell: (info) => {
        const row = info.row.original;
        return info.getValue() ? (
          <span className="font-mono" data-value={info.getValue()}>
            <SLATimer deadline={info.getValue()} isBreached={row.slaBreached} />
          </span>
        ) : (
          <span className="text-xs text-dark-500 font-mono">--</span>
        );
      },
      enableSorting: false,
    }),
    columnHelper.accessor(row => row.aiResult?.verdict || row.aiVerdict, {
      id: 'aiVerdict',
      header: 'AI Verdict',
      cell: (info) => <AIVerdictBadge verdict={info.getValue()} />,
    }),
    columnHelper.accessor(row => row.aiResult?.fraudScore ?? row.fraudScore, {
      id: 'fraudScore',
      header: 'Fraud Score',
      cell: (info) => <FraudBadge score={info.getValue()} />,
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: (info) => <StatusBadge status={info.getValue()} />,
    }),
  ], []);

  const statusOptions = [
    { value: 'ready_for_review', label: 'Ready for Review' },
    { value: 'in_review', label: 'In Review' },
    { value: 'query_raised', label: 'Query Raised' },
    { value: 'ai_processing', label: 'AI Processing' },
    { value: 'pending_docs', label: 'Pending Docs' },
  ];

  return (
    <div className="space-y-6" style={{ animation: 'fadeUp 0.5s ease-out' }}>
      <PageHeader
        title="Pre-Auth Queue"
        description="Pre-authorization claims requiring review"
        actions={
          <Button variant="ghost" size="sm" onClick={fetchQueue} disabled={loading}>
            <HiRefresh className={cn('w-4 h-4', loading && 'animate-spin')} />
            Refresh
          </Button>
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
        <Badge variant="teal">{sortedClaims.length} claims</Badge>
      </div>

      {/* Table */}
      {loading ? (
        <SkeletonTable rows={8} />
      ) : sortedClaims.length === 0 ? (
        <EmptyState
          icon={HiShieldCheck}
          title="No pre-auth claims"
          description={statusFilter ? 'No claims match the selected filter' : 'All pre-auth claims have been processed'}
        />
      ) : (
        <DataTable
          columns={columns}
          data={sortedClaims}
          searchable
          searchPlaceholder="Search by claim #, patient, hospital..."
          pageSize={15}
          onRowClick={(row) => navigate(`/processor/claims/${row._id || row.id}`)}
        />
      )}
    </div>
  );
}
