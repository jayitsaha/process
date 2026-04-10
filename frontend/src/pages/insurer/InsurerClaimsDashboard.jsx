import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { getInsurerStats } from '../../api/insurers';
import PageHeader from '../../components/layout/PageHeader';
import StatCard from '../../components/ui/StatCard';
import DataTable from '../../components/ui/DataTable';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Select from '../../components/ui/Select';
import StatusBadge from '../../components/ui/StatusBadge';
import Skeleton, { SkeletonCard, SkeletonTable } from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { cn } from '../../lib/utils';
import { CLAIM_STATUSES, CLAIM_PHASES, PHASE_LABELS } from '../../lib/constants';
import {
  HiDocumentText, HiCheckCircle, HiXCircle, HiClock,
  HiTrendingUp, HiFilter, HiRefresh, HiDownload
} from 'react-icons/hi';

function formatCurrency(val) {
  if (!val) return 'INR 0';
  return `INR ${Number(val).toLocaleString('en-IN')}`;
}

function formatDate(dateStr) {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function InsurerClaimsDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [claims, setClaims] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [phaseFilter, setPhaseFilter] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async (showToast = false) => {
    try {
      if (showToast) setRefreshing(true);
      const insurerId = user?.insurerId || user?.insurer;

      if (insurerId) {
        const res = await getInsurerStats(insurerId);
        const data = res.data || res;
        setStats(data);
        setClaims(data.claims || data.allClaims || []);
      } else {
        // Fallback: try fetching from claims endpoint
        const res = await fetch('/api/claims?role=insurer', {
          headers: { Authorization: `Bearer ${localStorage.getItem('claimflow_token')}` },
        });
        if (res.ok) {
          const data = await res.json();
          const claimsData = data.data || data.claims || data;
          setClaims(Array.isArray(claimsData) ? claimsData : []);
        }
      }
      if (showToast) toast.success('Data refreshed');
    } catch (err) {
      if (showToast) toast.error('Failed to refresh data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const filteredClaims = useMemo(() => {
    return claims.filter(c => {
      if (statusFilter && c.status !== statusFilter) return false;
      if (phaseFilter && c.phase !== phaseFilter) return false;
      return true;
    });
  }, [claims, statusFilter, phaseFilter]);

  const statCards = useMemo(() => {
    const total = claims.length;
    const approved = claims.filter(c => c.status === 'approved' || c.status === 'settled').length;
    const rejected = claims.filter(c => c.status === 'rejected').length;
    const pending = claims.filter(c => !['approved', 'rejected', 'settled'].includes(c.status)).length;

    const avgTat = stats?.avgTAT || (claims.length > 0
      ? Math.round(claims.reduce((acc, c) => {
          if (c.createdAt && c.updatedAt) {
            return acc + (new Date(c.updatedAt) - new Date(c.createdAt)) / 3600000;
          }
          return acc;
        }, 0) / claims.length)
      : 0);

    return [
      { title: 'Total Claims', value: total, icon: HiDocumentText, subtitle: 'All time' },
      { title: 'Approved', value: approved, icon: HiCheckCircle, trend: total ? Math.round((approved / total) * 100) : 0, trendUp: true, subtitle: `${total ? Math.round((approved / total) * 100) : 0}% approval rate` },
      { title: 'Rejected', value: rejected, icon: HiXCircle, subtitle: `${total ? Math.round((rejected / total) * 100) : 0}% rejection rate` },
      { title: 'Pending', value: pending, icon: HiClock, subtitle: 'Awaiting decision' },
      { title: 'Avg TAT', value: `${avgTat}h`, icon: HiTrendingUp, subtitle: 'Turnaround time' },
    ];
  }, [claims, stats]);

  const columns = useMemo(() => [
    {
      accessorKey: 'claimNumber',
      header: 'Claim #',
      cell: ({ getValue }) => (
        <span className="font-mono text-xs text-accent-teal font-medium">{getValue() || '-'}</span>
      ),
    },
    {
      accessorKey: 'patientName',
      header: 'Patient',
      cell: ({ row }) => (
        <div>
          <p className="text-sm text-dark-200 font-medium">
            {row.original.patientName || row.original.patient?.name || '-'}
          </p>
          {row.original.policyNumber && (
            <p className="text-xs text-dark-500">Policy: {row.original.policyNumber}</p>
          )}
        </div>
      ),
    },
    {
      accessorKey: 'hospitalName',
      header: 'Hospital',
      cell: ({ row }) => (
        <span className="text-sm text-dark-300">
          {row.original.hospitalName || row.original.hospital?.name || '-'}
        </span>
      ),
    },
    {
      accessorKey: 'phase',
      header: 'Phase',
      cell: ({ getValue }) => {
        const val = getValue();
        return (
          <Badge variant={val === 'pre_auth' ? 'blue' : 'violet'}>
            {PHASE_LABELS[val] || val || '-'}
          </Badge>
        );
      },
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ getValue }) => <StatusBadge status={getValue()} />,
    },
    {
      accessorKey: 'claimedAmount',
      header: 'Amount',
      cell: ({ row }) => (
        <div>
          <p className="text-sm font-medium text-dark-200">
            {formatCurrency(row.original.claimedAmount || row.original.amount)}
          </p>
          {row.original.approvedAmount && row.original.approvedAmount !== row.original.claimedAmount && (
            <p className="text-xs text-emerald-400">
              Approved: {formatCurrency(row.original.approvedAmount)}
            </p>
          )}
        </div>
      ),
    },
    {
      accessorKey: 'createdAt',
      header: 'Date',
      cell: ({ row }) => (
        <span className="text-xs text-dark-400">
          {formatDate(row.original.createdAt || row.original.submittedAt)}
        </span>
      ),
    },
  ], []);

  const statusOptions = [
    { value: 'intake', label: 'Intake' },
    { value: 'ai_processing', label: 'AI Processing' },
    { value: 'pending_docs', label: 'Pending Docs' },
    { value: 'ready_for_review', label: 'Ready for Review' },
    { value: 'in_review', label: 'In Review' },
    { value: 'approved', label: 'Approved' },
    { value: 'rejected', label: 'Rejected' },
    { value: 'escalated', label: 'Escalated' },
    { value: 'settled', label: 'Settled' },
  ];

  const phaseOptions = [
    { value: 'pre_auth', label: 'Pre-Auth' },
    { value: 'final_claim', label: 'Final Claim' },
  ];

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
        <SkeletonTable rows={10} />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in" style={{ animation: 'fadeUp 0.5s ease-out' }}>
      <PageHeader
        title="Claims Dashboard"
        description={`${claims.length} total claims across all products`}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={() => fetchData(true)} disabled={refreshing}>
              <HiRefresh className={cn('w-4 h-4', refreshing && 'animate-spin')} />
              Refresh
            </Button>
            <Button variant="secondary">
              <HiDownload className="w-4 h-4" />
              Export
            </Button>
          </div>
        }
      />

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {statCards.map((s) => (
          <div key={s.title} className="cyber-corners">
            <StatCard {...s} />
          </div>
        ))}
      </div>

      {/* Filter Bar */}
      <Card className="glass-panel flex flex-wrap items-center gap-4 p-4">
        <div className="flex items-center gap-2 text-dark-400">
          <HiFilter className="w-4 h-4" />
          <span className="text-sm font-medium">Filters</span>
        </div>
        <Select
          options={statusOptions}
          placeholder="All Statuses"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-48"
        />
        <Select
          options={phaseOptions}
          placeholder="All Phases"
          value={phaseFilter}
          onChange={(e) => setPhaseFilter(e.target.value)}
          className="w-48"
        />
        {(statusFilter || phaseFilter) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => { setStatusFilter(''); setPhaseFilter(''); }}
          >
            Clear filters
          </Button>
        )}
        <span className="text-xs text-dark-500 ml-auto">
          Showing {filteredClaims.length} of {claims.length} claims
        </span>
      </Card>

      {/* Claims Table */}
      {filteredClaims.length === 0 ? (
        <EmptyState
          icon={HiDocumentText}
          title={statusFilter || phaseFilter ? 'No claims match your filters' : 'No claims yet'}
          description={statusFilter || phaseFilter ? 'Try adjusting the filters' : 'Claims will appear here once submitted by the TPA'}
          action={
            (statusFilter || phaseFilter) && (
              <Button variant="secondary" size="sm" onClick={() => { setStatusFilter(''); setPhaseFilter(''); }}>
                Clear filters
              </Button>
            )
          }
        />
      ) : (
        <DataTable
          columns={columns}
          data={filteredClaims}
          searchable
          searchPlaceholder="Search by claim #, patient, hospital..."
          pageSize={15}
          onRowClick={(row) => navigate(`/insurer/claims/${row._id || row.id}`)}
        />
      )}
    </div>
  );
}
