import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getPolicies } from '../../api/policies';
import PageHeader from '../../components/layout/PageHeader';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import SearchInput from '../../components/ui/SearchInput';
import Skeleton, { SkeletonCard } from '../../components/ui/Skeleton';
import EmptyState from '../../components/ui/EmptyState';
import { cn } from '../../lib/utils';
import {
  HiCollection, HiPlus, HiUserGroup, HiDocumentText,
  HiArrowRight, HiShieldCheck, HiCalendar, HiCurrencyRupee
} from 'react-icons/hi';

const typeIcons = {
  group_health: HiUserGroup,
  retail_health: HiShieldCheck,
  personal_accident: HiShieldCheck,
  critical_illness: HiShieldCheck,
};

const typeColors = {
  group_health: 'from-teal-500/20 to-transparent',
  retail_health: 'from-violet-500/20 to-transparent',
  personal_accident: 'from-amber-500/20 to-transparent',
  critical_illness: 'from-rose-500/20 to-transparent',
};

function formatCurrency(val) {
  if (!val) return '-';
  const num = Number(val);
  if (num >= 10000000) return `INR ${(num / 10000000).toFixed(1)}Cr`;
  if (num >= 100000) return `INR ${(num / 100000).toFixed(1)}L`;
  return `INR ${num.toLocaleString('en-IN')}`;
}

function formatDate(dateStr) {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function PolicyCard({ policy, onClick }) {
  const policyType = policy.type || policy.policyType || 'group_health';
  const Icon = typeIcons[policyType] || HiCollection;
  const gradient = typeColors[policyType] || typeColors.group_health;
  const isActive = (policy.status || 'active') === 'active';

  return (
    <Card hover onClick={onClick} className="group relative overflow-hidden glass-card cyber-corners">
      {/* Gradient accent */}
      <div className={cn('absolute top-0 left-0 right-0 h-1 bg-gradient-to-r', gradient.replace('to-transparent', 'to-dark-800'))} />

      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={cn('p-2.5 rounded-xl', isActive ? 'bg-accent-teal/10' : 'bg-dark-700')}>
            <Icon className={cn('w-5 h-5', isActive ? 'text-accent-teal' : 'text-dark-400')} />
          </div>
          <div>
            <h3 className="text-base font-semibold text-dark-200 group-hover:text-accent-teal transition-colors">
              {policy.name || policy.productName}
            </h3>
            <p className="text-xs text-dark-500 capitalize mt-0.5">
              {(policyType || '').replace(/_/g, ' ')}
            </p>
          </div>
        </div>
        <Badge variant={isActive ? 'emerald' : policy.status === 'draft' ? 'amber' : 'rose'}>
          {policy.status || 'active'}
        </Badge>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="bg-dark-800/50 rounded-lg px-3 py-2">
          <div className="flex items-center gap-1.5 mb-1">
            <HiUserGroup className="w-3.5 h-3.5 text-dark-500" />
            <span className="text-[10px] text-dark-500 uppercase">Members</span>
          </div>
          <p className="text-sm font-semibold text-dark-200">
            {(policy.memberCount || policy.totalMembers || 0).toLocaleString('en-IN')}
          </p>
        </div>
        <div className="bg-dark-800/50 rounded-lg px-3 py-2">
          <div className="flex items-center gap-1.5 mb-1">
            <HiDocumentText className="w-3.5 h-3.5 text-dark-500" />
            <span className="text-[10px] text-dark-500 uppercase">Claims</span>
          </div>
          <p className="text-sm font-semibold text-dark-200">
            {(policy.claimCount || policy.totalClaims || 0).toLocaleString('en-IN')}
          </p>
        </div>
        <div className="bg-dark-800/50 rounded-lg px-3 py-2">
          <div className="flex items-center gap-1.5 mb-1">
            <HiCurrencyRupee className="w-3.5 h-3.5 text-dark-500" />
            <span className="text-[10px] text-dark-500 uppercase">Sum Insured</span>
          </div>
          <p className="text-sm font-semibold text-dark-200">
            {formatCurrency(policy.sumInsured || policy.maxCover)}
          </p>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-3 border-t border-dark-700">
        <div className="flex items-center gap-1.5 text-xs text-dark-500">
          <HiCalendar className="w-3.5 h-3.5" />
          {policy.validFrom
            ? `${formatDate(policy.validFrom)} - ${formatDate(policy.validTo)}`
            : 'No dates set'
          }
        </div>
        <HiArrowRight className="w-4 h-4 text-dark-500 group-hover:text-accent-teal transition-colors" />
      </div>
    </Card>
  );
}

export default function PolicyProductsPage() {
  const navigate = useNavigate();
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    async function fetchPolicies() {
      try {
        const res = await getPolicies();
        const data = res.data || res;
        setPolicies(Array.isArray(data) ? data : []);
      } catch (err) {
        toast.error('Failed to load policy products');
      } finally {
        setLoading(false);
      }
    }
    fetchPolicies();
  }, []);

  const filtered = policies.filter(p => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      (p.name || p.productName || '').toLowerCase().includes(q) ||
      (p.type || p.policyType || '').toLowerCase().includes(q) ||
      (p.status || '').toLowerCase().includes(q)
    );
  });

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-36" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in" style={{ animation: 'fadeUp 0.5s ease-out' }}>
      <PageHeader
        title="Policy Products"
        description={`${policies.length} product${policies.length !== 1 ? 's' : ''} configured`}
        actions={
          <Button onClick={() => navigate('/insurer/onboarding')}>
            <HiPlus className="w-4 h-4" />
            Add Product
          </Button>
        }
      />

      {/* Search & filters */}
      <div className="flex items-center gap-4 backdrop-blur-sm">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search products..."
          className="max-w-sm"
        />
        <div className="flex items-center gap-2 ml-auto">
          <Badge variant="emerald">
            {policies.filter(p => (p.status || 'active') === 'active').length} Active
          </Badge>
          <Badge variant="amber">
            {policies.filter(p => p.status === 'draft').length} Draft
          </Badge>
        </div>
      </div>

      {/* Policy Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={HiCollection}
          title={search ? 'No products match your search' : 'No policy products yet'}
          description={search ? 'Try a different search term' : 'Start an onboarding session to create your first policy product'}
          action={
            !search && (
              <Button onClick={() => navigate('/insurer/onboarding')}>
                <HiPlus className="w-4 h-4" />
                Start Onboarding
              </Button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((policy) => (
            <PolicyCard
              key={policy._id || policy.id}
              policy={policy}
              onClick={() => navigate(`/insurer/products/${policy._id || policy.id}`)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
