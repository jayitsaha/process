import { useState, useEffect, useMemo } from 'react';
import toast from 'react-hot-toast';
import {
  HiOfficeBuilding, HiSearch, HiUserGroup, HiDocumentText,
  HiShieldCheck, HiCog, HiChevronRight, HiRefresh,
  HiCheckCircle, HiXCircle, HiBadgeCheck, HiCollection,
  HiTrendingUp, HiAdjustments, HiExternalLink
} from 'react-icons/hi';
import { getInsurers, getInsurer, getInsurerStats, updateInsurer } from '../../api/insurers';
import PageHeader from '../../components/layout/PageHeader';
import Card, { CardHeader, CardTitle } from '../../components/ui/Card';
import StatCard from '../../components/ui/StatCard';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import SearchInput from '../../components/ui/SearchInput';
import Skeleton, { SkeletonCard } from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { formatCurrency } from '../../lib/formatters';
import { cn } from '../../lib/utils';

const STATUS_BADGE = {
  active: { variant: 'emerald', label: 'Active' },
  inactive: { variant: 'rose', label: 'Inactive' },
  pending: { variant: 'amber', label: 'Pending' },
  onboarding: { variant: 'blue', label: 'Onboarding' },
};

export default function InsurerManagementPage() {
  const [insurers, setInsurers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedInsurer, setSelectedInsurer] = useState(null);
  const [insurerDetail, setInsurerDetail] = useState(null);
  const [insurerStats, setInsurerStats] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [settingsForm, setSettingsForm] = useState({
    autoApproveThreshold: '',
    escalationTriggerAmount: '',
    escalationTriggerDays: '',
    slaHours: '',
  });
  const [saving, setSaving] = useState(false);

  const fetchInsurers = async () => {
    setLoading(true);
    try {
      const res = await getInsurers();
      const data = res.data || res.insurers || res || [];
      setInsurers(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error('Failed to load insurers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInsurers();
  }, []);

  const filtered = useMemo(() => {
    let list = insurers;
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(i =>
        (i.name || '').toLowerCase().includes(q) ||
        (i.irdaiRegistration || i.irdaiRegNo || '').toLowerCase().includes(q) ||
        (i.code || '').toLowerCase().includes(q)
      );
    }
    if (statusFilter !== 'all') {
      list = list.filter(i => (i.status || 'active') === statusFilter);
    }
    return list;
  }, [insurers, search, statusFilter]);

  const openDetail = async (insurer) => {
    setSelectedInsurer(insurer);
    setShowDetailModal(true);
    setDetailLoading(true);
    try {
      const [detailRes, statsRes] = await Promise.allSettled([
        getInsurer(insurer._id || insurer.id),
        getInsurerStats(insurer._id || insurer.id),
      ]);
      if (detailRes.status === 'fulfilled') {
        setInsurerDetail(detailRes.value.data || detailRes.value);
      }
      if (statsRes.status === 'fulfilled') {
        setInsurerStats(statsRes.value.data || statsRes.value);
      }
    } catch (err) {
      toast.error('Failed to load insurer details');
    } finally {
      setDetailLoading(false);
    }
  };

  const openSettings = (insurer, e) => {
    e?.stopPropagation();
    setSelectedInsurer(insurer);
    setSettingsForm({
      autoApproveThreshold: insurer.settings?.autoApproveThreshold || insurer.autoApproveThreshold || '',
      escalationTriggerAmount: insurer.settings?.escalationTriggerAmount || insurer.escalationTriggerAmount || '',
      escalationTriggerDays: insurer.settings?.escalationTriggerDays || insurer.escalationTriggerDays || '',
      slaHours: insurer.settings?.slaHours || insurer.slaHours || '',
    });
    setShowSettingsModal(true);
  };

  const saveSettings = async () => {
    if (!selectedInsurer) return;
    setSaving(true);
    try {
      await updateInsurer(selectedInsurer._id || selectedInsurer.id, {
        settings: {
          autoApproveThreshold: Number(settingsForm.autoApproveThreshold) || 0,
          escalationTriggerAmount: Number(settingsForm.escalationTriggerAmount) || 0,
          escalationTriggerDays: Number(settingsForm.escalationTriggerDays) || 0,
          slaHours: Number(settingsForm.slaHours) || 0,
        },
      });
      toast.success('Insurer settings updated');
      setShowSettingsModal(false);
      fetchInsurers();
    } catch (err) {
      toast.error('Failed to update settings');
    } finally {
      setSaving(false);
    }
  };

  const totalMembers = insurers.reduce((acc, i) => acc + (i.memberCount || i.totalMembers || 0), 0);
  const activeInsurers = insurers.filter(i => (i.status || 'active') === 'active').length;

  return (
    <div className="space-y-6 animate-fade-in" style={{ animation: 'fadeUp 0.5s ease-out' }}>
      <PageHeader
        title="Insurer Management"
        description="Manage insurer configurations, policies, and claim settings"
        actions={
          <Button variant="ghost" size="sm" onClick={fetchInsurers} disabled={loading}>
            <HiRefresh className={cn('w-4 h-4', loading && 'animate-spin')} />
            Refresh
          </Button>
        }
      />

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
        ) : (
          <>
            <StatCard title="Total Insurers" value={insurers.length} icon={HiOfficeBuilding} subtitle="Registered partners" />
            <StatCard title="Active Insurers" value={activeInsurers} icon={HiCheckCircle} subtitle="Currently operational" />
            <StatCard title="Total Members" value={totalMembers.toLocaleString('en-IN')} icon={HiUserGroup} subtitle="Covered lives" />
            <StatCard title="Active Products" value={insurers.reduce((a, i) => a + (i.productCount || i.products?.length || 0), 0)} icon={HiCollection} subtitle="Policy products" />
          </>
        )}
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search insurers by name, IRDAI reg..."
          className="flex-1 max-w-md"
        />
        <div className="flex gap-2">
          {['all', 'active', 'inactive', 'onboarding'].map(status => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200',
                statusFilter === status
                  ? 'bg-accent-teal/20 text-accent-teal border border-accent-teal/30 shadow-[0_0_12px_rgba(20,184,166,0.15)]'
                  : 'bg-dark-800 text-dark-400 border border-dark-700 hover:text-dark-200'
              )}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Insurer Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="glass p-6 space-y-4">
              <Skeleton className="h-10 w-10 rounded-lg" />
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
              <div className="grid grid-cols-3 gap-3">
                <Skeleton className="h-12" />
                <Skeleton className="h-12" />
                <Skeleton className="h-12" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={HiOfficeBuilding}
          title="No insurers found"
          description={search ? 'Try adjusting your search criteria' : 'No insurers registered yet'}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((insurer) => {
            const statusConf = STATUS_BADGE[insurer.status || 'active'] || STATUS_BADGE.active;
            return (
              <div
                key={insurer._id || insurer.id}
                onClick={() => openDetail(insurer)}
                className="glass-card cyber-corners p-5 hover:bg-glass-medium hover:border-white/10 transition-all duration-300 cursor-pointer hover:-translate-y-0.5 group"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-lg bg-gradient-to-br from-accent-teal/20 to-accent-violet/20 border border-white/10 flex items-center justify-center flex-shrink-0">
                      {insurer.logo ? (
                        <img src={insurer.logo} alt="" className="w-7 h-7 rounded object-contain" />
                      ) : (
                        <HiOfficeBuilding className="w-5 h-5 text-accent-teal" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-dark-100 group-hover:text-accent-teal transition-colors truncate">
                        {insurer.name}
                      </h3>
                      <p className="text-xs text-dark-500 font-mono mt-0.5">
                        IRDAI: {insurer.irdaiRegistration || insurer.irdaiRegNo || '-'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={statusConf.variant}>{statusConf.label}</Badge>
                    <button
                      onClick={(e) => openSettings(insurer, e)}
                      className="p-1.5 rounded-lg hover:bg-dark-700 text-dark-500 hover:text-accent-teal transition-colors opacity-0 group-hover:opacity-100"
                      title="Settings"
                    >
                      <HiCog className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-dark-800/60 rounded-lg p-2.5 text-center">
                    <p className="text-lg font-bold text-dark-100">{insurer.productCount || insurer.products?.length || 0}</p>
                    <p className="text-[10px] text-dark-500 uppercase tracking-wider">Products</p>
                  </div>
                  <div className="bg-dark-800/60 rounded-lg p-2.5 text-center">
                    <p className="text-lg font-bold text-dark-100">{(insurer.memberCount || insurer.totalMembers || 0).toLocaleString('en-IN')}</p>
                    <p className="text-[10px] text-dark-500 uppercase tracking-wider">Members</p>
                  </div>
                  <div className="bg-dark-800/60 rounded-lg p-2.5 text-center">
                    <p className="text-lg font-bold text-dark-100">{insurer.activeClaims || insurer.claimsCount || 0}</p>
                    <p className="text-[10px] text-dark-500 uppercase tracking-wider">Claims</p>
                  </div>
                </div>

                <div className="flex items-center justify-between mt-3 pt-3 border-t border-dark-700/50">
                  <span className="text-xs text-dark-500">
                    {insurer.contactEmail || insurer.email || 'No email'}
                  </span>
                  <HiChevronRight className="w-4 h-4 text-dark-600 group-hover:text-accent-teal transition-colors" />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detail Modal */}
      <Modal
        open={showDetailModal}
        onClose={() => { setShowDetailModal(false); setInsurerDetail(null); setInsurerStats(null); }}
        title={selectedInsurer?.name || 'Insurer Details'}
        description={`IRDAI: ${selectedInsurer?.irdaiRegistration || selectedInsurer?.irdaiRegNo || '-'}`}
        size="xl"
      >
        {detailLoading ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20" />)}
            </div>
            <Skeleton className="h-40" />
            <Skeleton className="h-32" />
          </div>
        ) : (
          <div className="space-y-5 max-h-[65vh] overflow-y-auto pr-1">
            {/* Stats row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-dark-700/50 rounded-lg p-3 text-center">
                <p className="text-xl font-bold text-accent-teal">{insurerStats?.totalClaims || insurerDetail?.totalClaims || 0}</p>
                <p className="text-xs text-dark-400">Total Claims</p>
              </div>
              <div className="bg-dark-700/50 rounded-lg p-3 text-center">
                <p className="text-xl font-bold text-emerald-400">{insurerStats?.approvedClaims || insurerDetail?.approvedClaims || 0}</p>
                <p className="text-xs text-dark-400">Approved</p>
              </div>
              <div className="bg-dark-700/50 rounded-lg p-3 text-center">
                <p className="text-xl font-bold text-rose-400">{insurerStats?.rejectedClaims || insurerDetail?.rejectedClaims || 0}</p>
                <p className="text-xs text-dark-400">Rejected</p>
              </div>
              <div className="bg-dark-700/50 rounded-lg p-3 text-center">
                <p className="text-xl font-bold text-amber-400">{formatCurrency(insurerStats?.totalSettled || insurerDetail?.totalSettled || 0)}</p>
                <p className="text-xs text-dark-400">Total Settled</p>
              </div>
            </div>

            {/* Policy Configs */}
            <div>
              <h4 className="text-sm font-semibold text-dark-200 uppercase tracking-wider mb-3 flex items-center gap-2">
                <HiCollection className="w-4 h-4 text-accent-violet" />
                Policy Products
              </h4>
              {(insurerDetail?.products || insurerDetail?.policies || []).length === 0 ? (
                <p className="text-sm text-dark-500 py-4 text-center">No policy products configured</p>
              ) : (
                <div className="space-y-2">
                  {(insurerDetail?.products || insurerDetail?.policies || []).map((p, i) => (
                    <div key={p._id || i} className="flex items-center justify-between p-3 bg-dark-800/50 rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-dark-200">{p.name || p.productName}</p>
                        <p className="text-xs text-dark-500">{p.type || 'Group Health'} &bull; {p.memberCount || 0} members</p>
                      </div>
                      <Badge variant={p.status === 'active' ? 'emerald' : 'amber'}>{p.status || 'active'}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Claim Stats */}
            <div>
              <h4 className="text-sm font-semibold text-dark-200 uppercase tracking-wider mb-3 flex items-center gap-2">
                <HiTrendingUp className="w-4 h-4 text-accent-teal" />
                Claim Statistics
              </h4>
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-dark-800/50 rounded-lg p-3">
                  <p className="text-sm font-bold text-dark-100">{insurerStats?.avgTAT || insurerDetail?.avgTAT || '-'}</p>
                  <p className="text-xs text-dark-500">Avg TAT (hrs)</p>
                </div>
                <div className="bg-dark-800/50 rounded-lg p-3">
                  <p className="text-sm font-bold text-dark-100">{insurerStats?.slaCompliance || insurerDetail?.slaCompliance || '-'}%</p>
                  <p className="text-xs text-dark-500">SLA Compliance</p>
                </div>
                <div className="bg-dark-800/50 rounded-lg p-3">
                  <p className="text-sm font-bold text-dark-100">{insurerStats?.approvalRate || insurerDetail?.approvalRate || '-'}%</p>
                  <p className="text-xs text-dark-500">Approval Rate</p>
                </div>
              </div>
            </div>

            {/* Hospital Network */}
            <div>
              <h4 className="text-sm font-semibold text-dark-200 uppercase tracking-wider mb-3 flex items-center gap-2">
                <HiBadgeCheck className="w-4 h-4 text-blue-400" />
                Hospital Network
              </h4>
              {(insurerDetail?.hospitals || insurerDetail?.networkHospitals || []).length === 0 ? (
                <p className="text-sm text-dark-500 py-4 text-center">No hospital network data available</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {(insurerDetail?.hospitals || insurerDetail?.networkHospitals || []).slice(0, 12).map((h, i) => (
                    <span key={h._id || i} className="px-2.5 py-1 bg-dark-800/50 border border-dark-700 rounded-lg text-xs text-dark-300">
                      {h.name || h}
                    </span>
                  ))}
                  {(insurerDetail?.hospitals || insurerDetail?.networkHospitals || []).length > 12 && (
                    <span className="px-2.5 py-1 bg-accent-teal/10 border border-accent-teal/20 rounded-lg text-xs text-accent-teal">
                      +{(insurerDetail.hospitals || insurerDetail.networkHospitals).length - 12} more
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Settings Preview */}
            <div>
              <h4 className="text-sm font-semibold text-dark-200 uppercase tracking-wider mb-3 flex items-center gap-2">
                <HiAdjustments className="w-4 h-4 text-amber-400" />
                Current Settings
              </h4>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-dark-800/50 rounded-lg p-3">
                  <p className="text-xs text-dark-500">Auto-Approve Threshold</p>
                  <p className="text-sm font-semibold text-dark-100 mt-1">
                    {formatCurrency(insurerDetail?.settings?.autoApproveThreshold || selectedInsurer?.settings?.autoApproveThreshold || 0)}
                  </p>
                </div>
                <div className="bg-dark-800/50 rounded-lg p-3">
                  <p className="text-xs text-dark-500">SLA Hours</p>
                  <p className="text-sm font-semibold text-dark-100 mt-1">
                    {insurerDetail?.settings?.slaHours || selectedInsurer?.settings?.slaHours || 24}h
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button variant="secondary" size="sm" onClick={() => setShowDetailModal(false)}>Close</Button>
              <Button size="sm" onClick={(e) => { setShowDetailModal(false); openSettings(selectedInsurer, e); }}>
                <HiCog className="w-4 h-4" />
                Edit Settings
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Settings Modal */}
      <Modal
        open={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        title="Insurer Settings"
        description={`Configure claim processing rules for ${selectedInsurer?.name || ''}`}
        size="md"
      >
        <div className="space-y-4">
          <Input
            label="Auto-Approve Threshold (INR)"
            type="number"
            placeholder="e.g. 50000"
            value={settingsForm.autoApproveThreshold}
            onChange={(e) => setSettingsForm(prev => ({ ...prev, autoApproveThreshold: e.target.value }))}
          />
          <Input
            label="Escalation Trigger Amount (INR)"
            type="number"
            placeholder="e.g. 500000"
            value={settingsForm.escalationTriggerAmount}
            onChange={(e) => setSettingsForm(prev => ({ ...prev, escalationTriggerAmount: e.target.value }))}
          />
          <Input
            label="Escalation Trigger Days (SLA breach)"
            type="number"
            placeholder="e.g. 3"
            value={settingsForm.escalationTriggerDays}
            onChange={(e) => setSettingsForm(prev => ({ ...prev, escalationTriggerDays: e.target.value }))}
          />
          <Input
            label="SLA Hours"
            type="number"
            placeholder="e.g. 24"
            value={settingsForm.slaHours}
            onChange={(e) => setSettingsForm(prev => ({ ...prev, slaHours: e.target.value }))}
          />
          <div className="flex justify-end gap-3 pt-3 border-t border-dark-700">
            <Button variant="secondary" onClick={() => setShowSettingsModal(false)}>Cancel</Button>
            <Button onClick={saveSettings} disabled={saving}>
              {saving ? 'Saving...' : 'Save Settings'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
