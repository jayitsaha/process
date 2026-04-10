import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { createColumnHelper } from '@tanstack/react-table';
import toast from 'react-hot-toast';
import {
  HiDownload, HiRefresh, HiUserAdd, HiSwitchHorizontal,
  HiFilter, HiSearch,
} from 'react-icons/hi';
import { getAllClaims, assignClaim, reassignClaim } from '../../api/claims';
import DataTable from '../../components/ui/DataTable';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/Tabs';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import SLATimer from '../../components/ui/SLATimer';
import Badge from '../../components/ui/Badge';
import Skeleton, { SkeletonTable } from '../../components/ui/Skeleton';
import ReassignDialog from '../../components/manager/ReassignDialog';
import { formatCurrency, formatDate } from '../../lib/formatters';
import { PHASE_LABELS } from '../../lib/constants';

const columnHelper = createColumnHelper();

const FILTER_TABS = [
  { value: 'all', label: 'All Claims' },
  { value: 'pre_auth_active', label: 'Pre-Auth Active' },
  { value: 'final_active', label: 'Final Active' },
  { value: 'awaiting_final', label: 'Awaiting Final' },
  { value: 'unassigned', label: 'Unassigned' },
  { value: 'sla_critical', label: 'SLA Critical' },
  { value: 'escalated', label: 'Escalated' },
];

export default function AllClaimsPage() {
  const navigate = useNavigate();
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [selectedRows, setSelectedRows] = useState([]);
  const [reassignOpen, setReassignOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchClaims = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (activeTab !== 'all') params.filter = activeTab;
      const res = await getAllClaims(params);
      setClaims(res.data || res.claims || res || []);
    } catch (err) {
      toast.error('Failed to load claims');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    fetchClaims();
    setSelectedRows([]);
  }, [fetchClaims]);

  const toggleRowSelection = (claim) => {
    setSelectedRows(prev => {
      const id = claim._id || claim.id;
      const exists = prev.find(c => (c._id || c.id) === id);
      if (exists) return prev.filter(c => (c._id || c.id) !== id);
      return [...prev, claim];
    });
  };

  const isSelected = (claim) => {
    const id = claim._id || claim.id;
    return selectedRows.some(c => (c._id || c.id) === id);
  };

  const handleReassign = async (processorId, claimsList) => {
    setActionLoading(true);
    try {
      await Promise.all(
        claimsList.map(c => reassignClaim(c._id || c.id, processorId))
      );
      toast.success(`${claimsList.length} claim(s) reassigned`);
      setReassignOpen(false);
      setSelectedRows([]);
      fetchClaims();
    } catch (err) {
      toast.error('Failed to reassign claims');
    } finally {
      setActionLoading(false);
    }
  };

  const handleExportCSV = () => {
    if (claims.length === 0) return;
    const headers = ['Claim #', 'Phase', 'Insurer', 'Hospital', 'Patient', 'Processor', 'Status', 'AI Verdict', 'Fraud Score', 'Amount', 'Created'];
    const rows = claims.map(c => [
      c.claimNumber || '',
      PHASE_LABELS[c.phase] || c.phase || '',
      c.insurer?.name || c.insurerName || '',
      c.hospital?.name || c.hospitalName || '',
      c.patient?.name || c.patientName || '',
      c.processor?.name || c.processorName || 'Unassigned',
      c.status || '',
      c.aiResult?.verdict || c.ai?.verdict || '',
      c.aiResult?.fraud?.score ?? c.fraudScore ?? '',
      c.claimedAmount || c.amount || '',
      c.createdAt || '',
    ]);
    const csvContent = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `claims_${activeTab}_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('CSV exported');
  };

  const columns = useMemo(() => [
    columnHelper.display({
      id: 'select',
      header: () => (
        <input
          type="checkbox"
          checked={selectedRows.length === claims.length && claims.length > 0}
          onChange={() => {
            if (selectedRows.length === claims.length) setSelectedRows([]);
            else setSelectedRows([...claims]);
          }}
          className="w-4 h-4 rounded border-dark-600 bg-dark-800 text-accent-teal focus:ring-accent-teal focus:ring-offset-0"
        />
      ),
      cell: ({ row }) => (
        <input
          type="checkbox"
          checked={isSelected(row.original)}
          onChange={(e) => { e.stopPropagation(); toggleRowSelection(row.original); }}
          className="w-4 h-4 rounded border-dark-600 bg-dark-800 text-accent-teal focus:ring-accent-teal focus:ring-offset-0"
        />
      ),
      size: 40,
    }),
    columnHelper.accessor('claimNumber', {
      header: 'Claim #',
      cell: (info) => (
        <span className="font-mono text-accent-teal font-medium">{info.getValue() || 'N/A'}</span>
      ),
    }),
    columnHelper.accessor('phase', {
      header: 'Phase',
      cell: (info) => (
        <Badge variant={info.getValue() === 'pre_auth' ? 'teal' : 'violet'}>
          {PHASE_LABELS[info.getValue()] || info.getValue()}
        </Badge>
      ),
    }),
    columnHelper.accessor(row => row.insurer?.name || row.insurerName, {
      id: 'insurer',
      header: 'Insurer',
      cell: (info) => <span className="text-dark-300 text-xs">{info.getValue() || '-'}</span>,
    }),
    columnHelper.accessor(row => row.hospital?.name || row.hospitalName, {
      id: 'hospital',
      header: 'Hospital',
      cell: (info) => <span className="text-dark-300 text-xs truncate max-w-[120px] block">{info.getValue() || '-'}</span>,
    }),
    columnHelper.accessor(row => row.patient?.name || row.patientName, {
      id: 'patient',
      header: 'Patient',
      cell: (info) => <span className="text-dark-200">{info.getValue() || '-'}</span>,
    }),
    columnHelper.accessor(row => row.processor?.name || row.processorName, {
      id: 'processor',
      header: 'Processor',
      cell: (info) => info.getValue()
        ? <span className="text-dark-300">{info.getValue()}</span>
        : <Badge variant="amber">Unassigned</Badge>,
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: (info) => <StatusBadge status={info.getValue()} />,
    }),
    columnHelper.display({
      id: 'sla',
      header: 'SLA',
      cell: ({ row }) => (
        <SLATimer
          deadline={row.original.slaDeadline || row.original.sla?.deadline}
          isBreached={row.original.slaBreached || row.original.sla?.breached}
        />
      ),
    }),
    columnHelper.accessor(row => row.aiResult?.verdict || row.ai?.verdict, {
      id: 'aiVerdict',
      header: 'AI Verdict',
      cell: (info) => {
        const v = info.getValue();
        if (!v) return <span className="text-dark-600">-</span>;
        const color = v.toLowerCase().includes('approve') ? 'emerald'
          : v.toLowerCase().includes('reject') ? 'rose' : 'amber';
        return <Badge variant={color}>{v}</Badge>;
      },
    }),
    columnHelper.accessor(row => row.aiResult?.fraud?.score ?? row.fraudScore, {
      id: 'fraudScore',
      header: 'Fraud',
      cell: (info) => {
        const score = info.getValue();
        if (score == null) return <span className="text-dark-600">-</span>;
        const color = score >= 70 ? 'text-rose-400' : score >= 40 ? 'text-amber-400' : 'text-emerald-400';
        return <span className={`font-mono font-semibold text-xs ${color}`}>{score}</span>;
      },
    }),
    columnHelper.accessor(row => row.claimedAmount || row.amount, {
      id: 'amount',
      header: 'Amount',
      cell: (info) => (
        <span className="font-medium text-dark-200 whitespace-nowrap">{formatCurrency(info.getValue())}</span>
      ),
    }),
    columnHelper.accessor('createdAt', {
      header: 'Created',
      cell: (info) => <span className="text-xs text-dark-400 whitespace-nowrap">{formatDate(info.getValue())}</span>,
    }),
  ], [claims, selectedRows]);

  return (
    <div className="space-y-5" style={{ animation: 'fadeUp 0.5s ease-out' }}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-dark-100">All Claims</h1>
          <p className="text-sm text-dark-400 mt-1">
            Manage and monitor all claims across the pipeline
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleExportCSV} disabled={claims.length === 0}>
            <HiDownload className="w-4 h-4" />
            Export CSV
          </Button>
          <Button variant="secondary" size="sm" onClick={() => fetchClaims()}>
            <HiRefresh className="w-4 h-4" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Filter Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="flex-wrap glass-card p-1">
          {FILTER_TABS.map(tab => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className={activeTab === tab.value ? 'shadow-[0_0_12px_rgba(20,184,166,0.2)]' : ''}
            >
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* Bulk Actions Toolbar */}
      {selectedRows.length > 0 && (
        <div className="glass-panel p-3 flex items-center gap-4 border border-accent-teal/30 animate-fade-in">
          <span className="text-sm text-dark-300">
            <span className="font-semibold text-accent-teal">{selectedRows.length}</span> claim{selectedRows.length !== 1 ? 's' : ''} selected
          </span>
          <div className="h-4 w-px bg-dark-600" />
          <Button size="sm" variant="secondary" onClick={() => setReassignOpen(true)}>
            <HiSwitchHorizontal className="w-4 h-4" />
            Reassign
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setSelectedRows([])}
            className="ml-auto"
          >
            Clear Selection
          </Button>
        </div>
      )}

      {/* Table */}
      {loading ? (
        <SkeletonTable rows={8} />
      ) : (
        <DataTable
          columns={columns}
          data={claims}
          searchable
          searchPlaceholder="Search by claim #, patient, hospital..."
          pageSize={15}
          onRowClick={(row) => navigate(`/manager/claims/${row._id || row.id}`)}
        />
      )}

      {/* Reassign Dialog */}
      <ReassignDialog
        open={reassignOpen}
        onClose={() => setReassignOpen(false)}
        claims={selectedRows}
        onConfirm={handleReassign}
        loading={actionLoading}
      />
    </div>
  );
}
