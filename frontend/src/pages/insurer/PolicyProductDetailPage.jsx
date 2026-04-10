import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getPolicy } from '../../api/policies';
import { getHospitals } from '../../api/hospitals';
import PageHeader from '../../components/layout/PageHeader';
import Card, { CardHeader, CardTitle } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/Tabs';
import Skeleton, { SkeletonCard, SkeletonTable } from '../../components/ui/Skeleton';
import PolicyRulesAccordion from '../../components/insurer/PolicyRulesAccordion';
import MemberTable from '../../components/insurer/MemberTable';
import HospitalNetworkSelector from '../../components/insurer/HospitalNetworkSelector';
import { cn } from '../../lib/utils';
import {
  HiArrowLeft, HiPencil, HiDocumentText, HiUserGroup,
  HiOfficeBuilding, HiShieldCheck, HiCalendar, HiCurrencyRupee,
  HiDownload, HiCollection
} from 'react-icons/hi';

function formatCurrency(val) {
  if (!val) return '-';
  return `INR ${Number(val).toLocaleString('en-IN')}`;
}

function formatDate(dateStr) {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function organizeRules(rules) {
  if (!rules || typeof rules !== 'object') return {};

  // Rules come as { sumInsuredTiers: [...], roomRentLimits: [...], ... }
  // Normalize: ensure each value is an array of objects
  const organized = {};
  for (const [key, value] of Object.entries(rules)) {
    if (key === '_id' || key === '__v') continue;
    if (Array.isArray(value)) {
      if (value.length > 0) organized[key] = value;
    } else if (value && typeof value === 'object') {
      // Nested object like preAuthRequirements or claimDocumentChecklist
      // Flatten into a single-item array showing key-value pairs
      organized[key] = [value];
    }
  }
  return organized;
}

// Legacy fallback for flat rule arrays
function organizeRulesLegacy(rules) {
  if (!Array.isArray(rules)) return {};
  const categories = {};
  rules.forEach((rule) => {
    const cat = rule.category || rule.type || 'other';
    if (!categories[cat]) categories[cat] = [];
    categories[cat].push(rule);
  });
  return categories;
}

export default function PolicyProductDetailPage() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const [policy, setPolicy] = useState(null);
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hospitalsLoading, setHospitalsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('rules');

  useEffect(() => {
    async function fetchPolicy() {
      try {
        const res = await getPolicy(productId);
        const data = res.data || res;
        setPolicy(data);
      } catch (err) {
        toast.error('Failed to load policy product');
        navigate('/insurer/products');
      } finally {
        setLoading(false);
      }
    }
    fetchPolicy();
  }, [productId, navigate]);

  useEffect(() => {
    if (activeTab === 'hospitals' && hospitals.length === 0) {
      fetchHospitals();
    }
  }, [activeTab]);

  async function fetchHospitals() {
    try {
      setHospitalsLoading(true);
      const policyHospitalIds = policy?.hospitalNetwork || policy?.hospitals || [];

      if (policyHospitalIds.length > 0) {
        const res = await getHospitals({ ids: policyHospitalIds.join(',') });
        const data = res.data || res;
        setHospitals(Array.isArray(data) ? data : []);
      } else {
        // Fetch all hospitals and mark empanelled ones
        const res = await getHospitals({ limit: 50 });
        const data = res.data || res;
        setHospitals(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      // silent fail
    } finally {
      setHospitalsLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10 rounded-lg" />
          <Skeleton className="h-8 w-64" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
        <SkeletonTable rows={8} />
      </div>
    );
  }

  if (!policy) return null;

  const policyType = (policy.type || policy.policyType || 'group_health').replace(/_/g, ' ');
  const isActive = (policy.status || 'active') === 'active';
  const rulesByCategory = organizeRules(policy.rules || policy.policyRules || {});
  const members = policy.members || policy.policyholders || [];

  const summaryStats = [
    {
      icon: HiShieldCheck,
      label: 'Policy Type',
      value: policyType,
    },
    {
      icon: HiCurrencyRupee,
      label: 'Sum Insured',
      value: formatCurrency(policy.sumInsured || policy.maxCover),
    },
    {
      icon: HiUserGroup,
      label: 'Members',
      value: (policy.memberCount || policy.totalMembers || members.length || 0).toLocaleString('en-IN'),
    },
    {
      icon: HiCalendar,
      label: 'Valid Period',
      value: policy.validFrom ? `${formatDate(policy.validFrom)} - ${formatDate(policy.validTo)}` : 'Not set',
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-4">
          <button
            onClick={() => navigate('/insurer/products')}
            className="p-2 rounded-lg hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors mt-0.5"
          >
            <HiArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-dark-100">{policy.name || policy.productName}</h1>
              <Badge variant={isActive ? 'emerald' : 'amber'}>{policy.status || 'active'}</Badge>
            </div>
            <p className="text-sm text-dark-400 mt-1 capitalize">{policyType}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="secondary">
            <HiDownload className="w-4 h-4" />
            Export
          </Button>
          <Button>
            <HiPencil className="w-4 h-4" />
            Edit Product
          </Button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryStats.map((s) => (
          <Card key={s.label} className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-dark-700">
              <s.icon className="w-5 h-5 text-accent-teal" />
            </div>
            <div>
              <p className="text-xs text-dark-500">{s.label}</p>
              <p className="text-sm font-semibold text-dark-200 capitalize">{s.value}</p>
            </div>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="rules">
            <div className="flex items-center gap-2">
              <HiDocumentText className="w-4 h-4" />
              Rules
              {Object.keys(rulesByCategory).length > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-dark-600 text-[10px] text-dark-300">
                  {Object.values(rulesByCategory).flat().length}
                </span>
              )}
            </div>
          </TabsTrigger>
          <TabsTrigger value="members">
            <div className="flex items-center gap-2">
              <HiUserGroup className="w-4 h-4" />
              Members
              {members.length > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-dark-600 text-[10px] text-dark-300">
                  {members.length}
                </span>
              )}
            </div>
          </TabsTrigger>
          <TabsTrigger value="hospitals">
            <div className="flex items-center gap-2">
              <HiOfficeBuilding className="w-4 h-4" />
              Hospital Network
            </div>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="rules">
          <PolicyRulesAccordion
            rulesByCategory={rulesByCategory}
            onEditCategory={(cat) => toast('Edit functionality coming soon', { icon: 'i' })}
          />
        </TabsContent>

        <TabsContent value="members">
          <MemberTable members={members} loading={false} />
        </TabsContent>

        <TabsContent value="hospitals">
          <HospitalNetworkSelector
            hospitals={hospitals}
            loading={hospitalsLoading}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
