import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  HiUsers, HiRefresh, HiSwitchHorizontal, HiSearch,
  HiSortDescending, HiViewGrid, HiViewList,
} from 'react-icons/hi';
import { getProcessorWorkload } from '../../api/reports';
import { getAllClaims, reassignClaim } from '../../api/claims';
import Button from '../../components/ui/Button';
import SearchInput from '../../components/ui/SearchInput';
import Skeleton, { SkeletonCard } from '../../components/ui/Skeleton';
import Badge from '../../components/ui/Badge';
import StatusBadge from '../../components/ui/StatusBadge';
import Avatar from '../../components/ui/Avatar';
import SLATimer from '../../components/ui/SLATimer';
import WorkloadCard from '../../components/manager/WorkloadCard';
import ReassignDialog from '../../components/manager/ReassignDialog';
import { formatCurrency, formatTimeAgo } from '../../lib/formatters';

export default function ProcessorWorkloadPage() {
  const navigate = useNavigate();
  const [processors, setProcessors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('activeClaims');
  const [selectedProcessor, setSelectedProcessor] = useState(null);
  const [processorClaims, setProcessorClaims] = useState([]);
  const [claimsLoading, setClaimsLoading] = useState(false);
  const [selectedClaims, setSelectedClaims] = useState([]);
  const [reassignOpen, setReassignOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [viewMode, setViewMode] = useState('grid');

  const fetchProcessors = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getProcessorWorkload();
      setProcessors(res.data || res.processors || res || []);
    } catch (err) {
      toast.error('Failed to load processor workload');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchProcessors(); }, [fetchProcessors]);

  const handleProcessorClick = async (processor) => {
    const procId = processor._id || processor.id;
    if (selectedProcessor && (selectedProcessor._id || selectedProcessor.id) === procId) {
      setSelectedProcessor(null);
      setProcessorClaims([]);
      setSelectedClaims([]);
      return;
    }
    setSelectedProcessor(processor);
    setSelectedClaims([]);
    setClaimsLoading(true);
    try {
      const res = await getAllClaims({ processorId: procId });
      setProcessorClaims(res.data || res.claims || res || []);
    } catch (err) {
      console.error('Failed to load processor claims:', err);
      setProcessorClaims([]);
    } finally {
      setClaimsLoading(false);
    }
  };

  const toggleClaimSelection = (claim) => {
    setSelectedClaims(prev => {
      const id = claim._id || claim.id;
      return prev.some(c => (c._id || c.id) === id)
        ? prev.filter(c => (c._id || c.id) !== id)
        : [...prev, claim];
    });
  };

  const handleReassign = async (processorId, claims) => {
    setActionLoading(true);
    try {
      await Promise.all(claims.map(c => reassignClaim(c._id || c.id, processorId)));
      toast.success(`${claims.length} claim(s) reassigned`);
      setReassignOpen(false);
      setSelectedClaims([]);
      fetchProcessors();
      if (selectedProcessor) handleProcessorClick(selectedProcessor);
    } catch (err) {
      toast.error('Reassignment failed');
    } finally {
      setActionLoading(false);
    }
  };

  // Filter and sort
  const filteredProcessors = processors
    .filter(p => !search || p.name?.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (sortBy === 'activeClaims') return (b.activeClaims || 0) - (a.activeClaims || 0);
      if (sortBy === 'slaCritical') return (b.slaCritical || 0) - (a.slaCritical || 0);
      if (sortBy === 'name') return (a.name || '').localeCompare(b.name || '');
      if (sortBy === 'avgReviewTime') return (a.avgReviewTime || 0) - (b.avgReviewTime || 0);
      return 0;
    });

  // Summary stats
  const totalActive = processors.reduce((s, p) => s + (p.activeClaims || 0), 0);
  const totalSLACritical = processors.reduce((s, p) => s + (p.slaCritical || 0), 0);
  const avgLoad = processors.length > 0 ? Math.round(totalActive / processors.length) : 0;
  const overloaded = processors.filter(p => (p.activeClaims || 0) >= (p.capacity || 15) * 0.9).length;

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-9 w-24" />
        </div>
        <div className="grid grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-56 w-full" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" style={{ animation: 'fadeUp 0.5s ease-out' }}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-dark-100">Processor Workload</h1>
          <p className="text-sm text-dark-400 mt-1">
            Monitor team capacity and manage claim assignments
          </p>
        </div>
        <Button variant="secondary" onClick={fetchProcessors}>
          <HiRefresh className="w-4 h-4" />
          Refresh
        </Button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass-card cyber-corners p-4 text-center">
          <p className="text-2xl font-bold text-dark-100">{processors.length}</p>
          <p className="text-xs text-dark-500 mt-1">Active Processors</p>
        </div>
        <div className="glass-card cyber-corners p-4 text-center">
          <p className="text-2xl font-bold text-dark-100">{totalActive}</p>
          <p className="text-xs text-dark-500 mt-1">Total Active Claims</p>
        </div>
        <div className="glass-card cyber-corners p-4 text-center">
          <p className={`text-2xl font-bold ${totalSLACritical > 0 ? 'text-rose-400' : 'text-dark-100'}`}>
            {totalSLACritical}
          </p>
          <p className="text-xs text-dark-500 mt-1">SLA-Critical Claims</p>
        </div>
        <div className="glass-card cyber-corners p-4 text-center">
          <p className={`text-2xl font-bold ${overloaded > 0 ? 'text-amber-400' : 'text-dark-100'}`}>
            {overloaded}
          </p>
          <p className="text-xs text-dark-500 mt-1">Overloaded Processors</p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-3 flex-wrap">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search processors..."
          className="w-64"
        />
        <div className="flex items-center gap-1 ml-auto">
          <span className="text-xs text-dark-500 mr-2">Sort by:</span>
          {[
            { value: 'activeClaims', label: 'Load' },
            { value: 'slaCritical', label: 'SLA-Critical' },
            { value: 'name', label: 'Name' },
            { value: 'avgReviewTime', label: 'Speed' },
          ].map(opt => (
            <button
              key={opt.value}
              onClick={() => setSortBy(opt.value)}
              className={`px-3 py-1.5 text-xs rounded-md transition-colors ${
                sortBy === opt.value
                  ? 'bg-dark-700 text-accent-teal'
                  : 'text-dark-400 hover:text-dark-200 hover:bg-dark-800'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <div className="h-6 w-px bg-dark-700" />
        <div className="flex gap-1">
          <button
            onClick={() => setViewMode('grid')}
            className={`p-1.5 rounded ${viewMode === 'grid' ? 'bg-dark-700 text-accent-teal' : 'text-dark-500 hover:text-dark-300'}`}
          >
            <HiViewGrid className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`p-1.5 rounded ${viewMode === 'list' ? 'bg-dark-700 text-accent-teal' : 'text-dark-500 hover:text-dark-300'}`}
          >
            <HiViewList className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Processor Grid/List */}
      <div className={viewMode === 'grid'
        ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
        : 'space-y-3'
      }>
        {filteredProcessors.map(processor => (
          <WorkloadCard
            key={processor._id || processor.id}
            processor={processor}
            onClick={handleProcessorClick}
            selected={selectedProcessor && (selectedProcessor._id || selectedProcessor.id) === (processor._id || processor.id)}
          />
        ))}
        {filteredProcessors.length === 0 && (
          <div className="col-span-full flex items-center justify-center h-32 text-dark-500 text-sm">
            No processors found
          </div>
        )}
      </div>

      {/* Selected Processor Claims Panel */}
      {selectedProcessor && (
        <div className="glass p-5 animate-fade-in">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Avatar name={selectedProcessor.name} src={selectedProcessor.avatar} size="md" />
              <div>
                <h3 className="text-base font-semibold text-dark-100">{selectedProcessor.name}&apos;s Claims</h3>
                <p className="text-xs text-dark-500">{processorClaims.length} active claims</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {selectedClaims.length > 0 && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setReassignOpen(true)}
                >
                  <HiSwitchHorizontal className="w-4 h-4" />
                  Reassign {selectedClaims.length} Claim{selectedClaims.length !== 1 ? 's' : ''}
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                onClick={() => { setSelectedProcessor(null); setProcessorClaims([]); setSelectedClaims([]); }}
              >
                Close
              </Button>
            </div>
          </div>

          {claimsLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}
            </div>
          ) : processorClaims.length === 0 ? (
            <div className="flex items-center justify-center h-24 text-dark-500 text-sm">
              No active claims assigned
            </div>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {processorClaims.map((claim, i) => {
                const claimId = claim._id || claim.id;
                const isChecked = selectedClaims.some(c => (c._id || c.id) === claimId);
                return (
                  <div
                    key={claimId || i}
                    className={`flex items-center gap-3 p-3 rounded-lg transition-colors cursor-pointer ${
                      isChecked ? 'bg-accent-teal/10 border border-accent-teal/30' : 'bg-dark-800/50 hover:bg-dark-700/50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleClaimSelection(claim)}
                      className="w-4 h-4 rounded border-dark-600 bg-dark-800 text-accent-teal focus:ring-accent-teal focus:ring-offset-0"
                    />
                    <div
                      className="flex-1 flex items-center gap-4 min-w-0"
                      onClick={() => navigate(`/manager/claims/${claimId}`)}
                    >
                      <span className="font-mono text-sm text-accent-teal font-medium">{claim.claimNumber || 'N/A'}</span>
                      <StatusBadge status={claim.status} />
                      <span className="text-xs text-dark-400 truncate">{claim.patient?.name || claim.patientName || '-'}</span>
                      <SLATimer
                        deadline={claim.slaDeadline || claim.sla?.deadline}
                        isBreached={claim.slaBreached || claim.sla?.breached}
                      />
                      <span className="text-sm font-medium text-dark-200 ml-auto whitespace-nowrap">
                        {formatCurrency(claim.claimedAmount || claim.amount)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Reassign Dialog */}
      <ReassignDialog
        open={reassignOpen}
        onClose={() => setReassignOpen(false)}
        claims={selectedClaims}
        onConfirm={handleReassign}
        loading={actionLoading}
      />
    </div>
  );
}
