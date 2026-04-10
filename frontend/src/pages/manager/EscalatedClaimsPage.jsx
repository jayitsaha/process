import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { createColumnHelper } from '@tanstack/react-table';
import toast from 'react-hot-toast';
import {
  HiExclamation, HiRefresh, HiShieldExclamation, HiClock,
  HiCurrencyRupee, HiUserCircle, HiDesktopComputer,
} from 'react-icons/hi';
import { getEscalated } from '../../api/claims';
import DataTable from '../../components/ui/DataTable';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import StatusBadge from '../../components/ui/StatusBadge';
import Skeleton, { SkeletonTable } from '../../components/ui/Skeleton';
import { formatCurrency, formatDateTime, formatTimeAgo } from '../../lib/formatters';

const columnHelper = createColumnHelper();

const PRIORITY_ORDER = {
  sla_breached: 0,
  fraud: 1,
  high_value: 2,
  processor: 3,
  system: 4,
  other: 5,
};

function getEscalationPriority(claim) {
  if (claim.slaBreached || claim.sla?.breached) return 'sla_breached';
  const reason = (claim.escalationReason || claim.reason || '').toLowerCase();
  if (reason.includes('fraud')) return 'fraud';
  if (reason.includes('high value') || reason.includes('high_value') || (claim.claimedAmount || claim.amount) >= 500000) return 'high_value';
  if (claim.escalationSource === 'processor' || reason.includes('processor')) return 'processor';
  return 'other';
}

function getPriorityConfig(priority) {
  switch (priority) {
    case 'sla_breached': return { label: 'SLA Breached', variant: 'rose', icon: HiClock };
    case 'fraud': return { label: 'Fraud Alert', variant: 'orange', icon: HiShieldExclamation };
    case 'high_value': return { label: 'High Value', variant: 'amber', icon: HiCurrencyRupee };
    case 'processor': return { label: 'Processor', variant: 'blue', icon: HiUserCircle };
    default: return { label: 'System', variant: 'gray', icon: HiDesktopComputer };
  }
}

export default function EscalatedClaimsPage() {
  const navigate = useNavigate();
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchEscalated = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getEscalated();
      const data = res.data || res.claims || res || [];
      // Sort by priority
      const sorted = [...data].sort((a, b) => {
        const pa = PRIORITY_ORDER[getEscalationPriority(a)] ?? 5;
        const pb = PRIORITY_ORDER[getEscalationPriority(b)] ?? 5;
        if (pa !== pb) return pa - pb;
        // Within same priority, most recent first
        return new Date(b.escalatedAt || b.updatedAt || 0) - new Date(a.escalatedAt || a.updatedAt || 0);
      });
      setClaims(sorted);
    } catch (err) {
      toast.error('Failed to load escalated claims');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchEscalated(); }, [fetchEscalated]);

  // Summary stats
  const slaBreached = claims.filter(c => getEscalationPriority(c) === 'sla_breached').length;
  const fraudFlags = claims.filter(c => getEscalationPriority(c) === 'fraud').length;
  const highValue = claims.filter(c => getEscalationPriority(c) === 'high_value').length;
  const totalAmount = claims.reduce((sum, c) => sum + (c.claimedAmount || c.amount || 0), 0);

  const columns = useMemo(() => [
    columnHelper.display({
      id: 'priority',
      header: '',
      cell: ({ row }) => {
        const priority = getEscalationPriority(row.original);
        const config = getPriorityConfig(priority);
        const Icon = config.icon;
        return (
          <div className={`w-8 h-8 rounded-full flex items-center justify-center bg-${config.variant === 'rose' ? 'rose' : config.variant === 'orange' ? 'orange' : config.variant === 'amber' ? 'amber' : config.variant === 'blue' ? 'blue' : 'gray'}-500/20`}>
            <Icon className={`w-4 h-4 text-${config.variant === 'rose' ? 'rose' : config.variant === 'orange' ? 'orange' : config.variant === 'amber' ? 'amber' : config.variant === 'blue' ? 'blue' : 'gray'}-400`} />
          </div>
        );
      },
      size: 50,
    }),
    columnHelper.accessor('claimNumber', {
      header: 'Claim #',
      cell: (info) => (
        <span className="font-mono text-accent-teal font-medium">{info.getValue() || 'N/A'}</span>
      ),
    }),
    columnHelper.accessor(row => row.patient?.name || row.patientName, {
      id: 'patient',
      header: 'Patient',
      cell: (info) => <span className="text-dark-200">{info.getValue() || '-'}</span>,
    }),
    columnHelper.accessor(row => row.hospital?.name || row.hospitalName, {
      id: 'hospital',
      header: 'Hospital',
      cell: (info) => <span className="text-dark-300 text-xs truncate max-w-[140px] block">{info.getValue() || '-'}</span>,
    }),
    columnHelper.accessor(row => row.escalationReason || row.reason, {
      id: 'reason',
      header: 'Escalation Reason',
      cell: (info) => (
        <span className="text-dark-300 text-sm truncate max-w-[200px] block">
          {info.getValue() || 'Not specified'}
        </span>
      ),
    }),
    columnHelper.display({
      id: 'source',
      header: 'Source',
      cell: ({ row }) => {
        const source = row.original.escalationSource || 'system';
        return (
          <Badge variant={source === 'processor' ? 'blue' : source === 'ai' ? 'violet' : 'gray'}>
            {source === 'processor' ? 'Processor' : source === 'ai' ? 'AI System' : 'System'}
          </Badge>
        );
      },
    }),
    columnHelper.accessor(row => row.aiResult?.fraud?.score ?? row.fraudScore, {
      id: 'fraudScore',
      header: 'Fraud Score',
      cell: (info) => {
        const score = info.getValue();
        if (score == null) return <span className="text-dark-600">-</span>;
        const color = score >= 70 ? 'text-rose-400 bg-rose-500/20' : score >= 40 ? 'text-amber-400 bg-amber-500/20' : 'text-emerald-400 bg-emerald-500/20';
        return (
          <span className={`inline-flex items-center px-2 py-0.5 rounded-full font-mono text-xs font-bold ${color}`}>
            {score}
          </span>
        );
      },
    }),
    columnHelper.accessor(row => row.claimedAmount || row.amount, {
      id: 'amount',
      header: 'Amount',
      cell: (info) => (
        <span className="font-medium text-dark-200 whitespace-nowrap">{formatCurrency(info.getValue())}</span>
      ),
    }),
    columnHelper.accessor(row => row.escalatedAt || row.updatedAt, {
      id: 'escalatedAt',
      header: 'Escalated At',
      cell: (info) => (
        <div>
          <p className="text-xs text-dark-300">{formatDateTime(info.getValue())}</p>
          <p className="text-[10px] text-dark-500">{formatTimeAgo(info.getValue())}</p>
        </div>
      ),
    }),
    columnHelper.display({
      id: 'priorityBadge',
      header: 'Priority',
      cell: ({ row }) => {
        const priority = getEscalationPriority(row.original);
        const config = getPriorityConfig(priority);
        return <Badge variant={config.variant}>{config.label}</Badge>;
      },
    }),
  ], []);

  return (
    <div className="space-y-6" style={{ animation: 'fadeUp 0.5s ease-out' }}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-500/20 flex items-center justify-center">
            <HiExclamation className="w-5 h-5 text-orange-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-dark-100">Escalated Claims</h1>
            <p className="text-sm text-dark-400 mt-0.5">
              Claims requiring immediate manager attention
            </p>
          </div>
        </div>
        <Button variant="secondary" onClick={fetchEscalated}>
          <HiRefresh className="w-4 h-4" />
          Refresh
        </Button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="glass-card p-4 border-l-2 border-l-orange-500">
          <div className="flex items-center gap-2 mb-2">
            <HiExclamation className="w-4 h-4 text-orange-400" />
            <span className="text-xs text-dark-500 uppercase tracking-wider">Total</span>
          </div>
          <p className="text-2xl font-bold text-dark-100">{claims.length}</p>
        </div>
        <div className="glass-card p-4 border-l-2 border-l-rose-500 border border-rose-500/20">
          <div className="flex items-center gap-2 mb-2">
            <HiClock className="w-4 h-4 text-rose-400" />
            <span className="text-xs text-dark-500 uppercase tracking-wider">SLA Breached</span>
          </div>
          <p className="text-2xl font-bold text-rose-400">{slaBreached}</p>
        </div>
        <div className="glass-card p-4 border-l-2 border-l-amber-500">
          <div className="flex items-center gap-2 mb-2">
            <HiShieldExclamation className="w-4 h-4 text-amber-400" />
            <span className="text-xs text-dark-500 uppercase tracking-wider">Fraud Flags</span>
          </div>
          <p className="text-2xl font-bold text-amber-400">{fraudFlags}</p>
        </div>
        <div className="glass-card p-4 border-l-2 border-l-violet-500">
          <div className="flex items-center gap-2 mb-2">
            <HiCurrencyRupee className="w-4 h-4 text-violet-400" />
            <span className="text-xs text-dark-500 uppercase tracking-wider">High Value</span>
          </div>
          <p className="text-2xl font-bold text-violet-400">{highValue}</p>
        </div>
        <div className="glass-card p-4 border-l-2 border-l-teal-500">
          <div className="flex items-center gap-2 mb-2">
            <HiCurrencyRupee className="w-4 h-4 text-teal-400" />
            <span className="text-xs text-dark-500 uppercase tracking-wider">Total Amount</span>
          </div>
          <p className="text-lg font-bold text-dark-100">{formatCurrency(totalAmount)}</p>
        </div>
      </div>

      {/* Priority Legend */}
      <div className="flex items-center gap-4 flex-wrap">
        <span className="text-xs text-dark-500">Priority order:</span>
        {['sla_breached', 'fraud', 'high_value', 'processor'].map(p => {
          const config = getPriorityConfig(p);
          return (
            <Badge key={p} variant={config.variant} className="gap-1">
              {config.label}
            </Badge>
          );
        })}
      </div>

      {/* Table */}
      {loading ? (
        <SkeletonTable rows={8} />
      ) : claims.length === 0 ? (
        <div className="glass p-12 flex flex-col items-center justify-center text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center mb-4">
            <HiShieldExclamation className="w-8 h-8 text-emerald-400" />
          </div>
          <h3 className="text-lg font-medium text-dark-200">No Escalated Claims</h3>
          <p className="text-sm text-dark-500 mt-1 max-w-md">
            All claims are being handled normally. Escalated claims requiring your attention will appear here.
          </p>
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={claims}
          searchable
          searchPlaceholder="Search by claim #, patient, reason..."
          pageSize={12}
          onRowClick={(row) => navigate(`/manager/claims/${row._id || row.id}`)}
        />
      )}
    </div>
  );
}
