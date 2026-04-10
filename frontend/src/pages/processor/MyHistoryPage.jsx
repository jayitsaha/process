import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { createColumnHelper } from '@tanstack/react-table';
import { HiClipboardList, HiRefresh } from 'react-icons/hi';
import { getHistory } from '../../api/claims';
import PageHeader from '../../components/layout/PageHeader';
import DataTable from '../../components/ui/DataTable';
import Badge from '../../components/ui/Badge';
import StatusBadge from '../../components/ui/StatusBadge';
import Button from '../../components/ui/Button';
import Skeleton, { SkeletonTable } from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { formatCurrency, formatDate } from '../../lib/formatters';
import { cn } from '../../lib/utils';

const columnHelper = createColumnHelper();

function DecisionBadge({ decision }) {
  if (!decision) return <Badge variant="gray">--</Badge>;
  const d = decision.toLowerCase();
  if (d === 'approved' || d === 'approve') return <Badge variant="emerald">Approved</Badge>;
  if (d === 'rejected' || d === 'reject') return <Badge variant="rose">Rejected</Badge>;
  if (d === 'escalated' || d === 'escalate') return <Badge variant="orange">Escalated</Badge>;
  if (d === 'query' || d === 'query_raised') return <Badge variant="amber">Query Raised</Badge>;
  return <Badge variant="default">{decision}</Badge>;
}

export default function MyHistoryPage() {
  const navigate = useNavigate();
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const res = await getHistory();
      const data = res.data || res.claims || res || [];
      setClaims(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to fetch history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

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
    columnHelper.accessor(row => row.decision?.type || row.decision || row.status, {
      id: 'decision',
      header: 'Decision',
      cell: (info) => <DecisionBadge decision={info.getValue()} />,
    }),
    columnHelper.accessor(row => row.decision?.approvedAmount || row.approvedAmount || row.claimedAmount, {
      id: 'amount',
      header: 'Amount',
      cell: (info) => (
        <span className="font-mono font-medium text-dark-200">{formatCurrency(info.getValue())}</span>
      ),
    }),
    columnHelper.accessor('phase', {
      header: 'Phase',
      cell: (info) => {
        const phase = info.getValue();
        return (
          <Badge variant={phase === 'pre_auth' ? 'violet' : 'blue'}>
            {phase === 'pre_auth' ? 'Pre-Auth' : 'Final Claim'}
          </Badge>
        );
      },
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: (info) => <StatusBadge status={info.getValue()} />,
    }),
    columnHelper.accessor(row => row.decision?.createdAt || row.decidedAt || row.updatedAt, {
      id: 'date',
      header: 'Decision Date',
      cell: (info) => <span className="text-sm text-dark-400">{formatDate(info.getValue())}</span>,
    }),
  ], []);

  // Stats
  const approvedCount = claims.filter(c => {
    const d = (c.decision?.type || c.decision || c.status || '').toLowerCase();
    return d === 'approved' || d === 'approve';
  }).length;
  const rejectedCount = claims.filter(c => {
    const d = (c.decision?.type || c.decision || c.status || '').toLowerCase();
    return d === 'rejected' || d === 'reject';
  }).length;

  return (
    <div className="space-y-6" style={{ animation: 'fadeUp 0.5s ease-out' }}>
      <PageHeader
        title="Decision History"
        description="Your past claim review decisions"
        actions={
          <Button variant="ghost" size="sm" onClick={fetchHistory} disabled={loading}>
            <HiRefresh className={cn('w-4 h-4', loading && 'animate-spin')} />
            Refresh
          </Button>
        }
      />

      {/* Summary Stats */}
      {!loading && claims.length > 0 && (
        <div className="flex items-center gap-4 flex-wrap">
          <div className="glass-panel px-4 py-2.5 rounded-lg flex items-center gap-2">
            <span className="text-sm text-dark-400">Total:</span>
            <span className="text-sm font-semibold font-mono text-dark-200">{claims.length}</span>
          </div>
          <div className="glass-panel px-4 py-2.5 rounded-lg flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="text-sm text-dark-400">Approved:</span>
            <span className="text-sm font-semibold font-mono text-emerald-400">{approvedCount}</span>
          </div>
          <div className="glass-panel px-4 py-2.5 rounded-lg flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-rose-400" />
            <span className="text-sm text-dark-400">Rejected:</span>
            <span className="text-sm font-semibold font-mono text-rose-400">{rejectedCount}</span>
          </div>
          <div className="glass-panel px-4 py-2.5 rounded-lg flex items-center gap-2">
            <span className="text-sm text-dark-400">Approval Rate:</span>
            <span className="text-sm font-semibold font-mono text-accent-teal">
              {claims.length > 0 ? ((approvedCount / claims.length) * 100).toFixed(1) : 0}%
            </span>
          </div>
        </div>
      )}

      {/* Table */}
      {loading ? (
        <SkeletonTable rows={10} />
      ) : claims.length === 0 ? (
        <EmptyState
          icon={HiClipboardList}
          title="No decision history"
          description="Your reviewed claims will appear here"
        />
      ) : (
        <DataTable
          columns={columns}
          data={claims}
          searchable
          searchPlaceholder="Search by claim #, patient, hospital..."
          pageSize={15}
          onRowClick={(row) => navigate(`/processor/claims/${row._id || row.id}`)}
        />
      )}
    </div>
  );
}
