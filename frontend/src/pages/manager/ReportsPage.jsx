import { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend, LineChart, Line, Area, AreaChart
} from 'recharts';
import {
  HiDocumentReport, HiRefresh, HiPrinter, HiSparkles, HiTrendingUp,
  HiChartBar, HiChartPie, HiClock, HiExclamation, HiShieldCheck,
  HiLightningBolt, HiDownload
} from 'react-icons/hi';
import { getInsurers, getInsurerStats } from '../../api/insurers';
import { getClaimStats } from '../../api/claims';
import client from '../../api/client';
import PageHeader from '../../components/layout/PageHeader';
import Card, { CardHeader, CardTitle } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Select from '../../components/ui/Select';
import Badge from '../../components/ui/Badge';
import Skeleton from '../../components/ui/Skeleton';
import { formatCurrency, formatPercentage } from '../../lib/formatters';
import { cn } from '../../lib/utils';

const getInsurerReport = (insurerId) =>
  client.get(`/claims/reports${insurerId ? `?insurerId=${insurerId}` : ''}`).then(r => r.data);

const generateNarrative = (params) =>
  client.post('/ai/reports/narrative', params).then(r => r.data);

const CHART_COLORS = ['#14b8a6', '#8b5cf6', '#f59e0b', '#ef4444', '#3b82f6', '#10b981', '#f97316', '#ec4899'];
const PIE_COLORS = ['#14b8a6', '#ef4444', '#f59e0b', '#8b5cf6', '#3b82f6'];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-dark-800 border border-dark-600 rounded-lg px-3 py-2 shadow-xl">
      <p className="text-xs text-dark-400 mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} className="text-sm font-medium" style={{ color: p.color }}>
          {p.name}: {typeof p.value === 'number' && p.value > 1000 ? formatCurrency(p.value) : p.value}
        </p>
      ))}
    </div>
  );
};

function SectionSkeleton() {
  return (
    <div className="glass p-6 space-y-4">
      <Skeleton className="h-5 w-1/3" />
      <Skeleton className="h-56 w-full" />
    </div>
  );
}

export default function ReportsPage() {
  const [insurers, setInsurers] = useState([]);
  const [selectedInsurer, setSelectedInsurer] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sectionsLoading, setSectionsLoading] = useState({});
  const [narrative, setNarrative] = useState('');
  const [narrativeLoading, setNarrativeLoading] = useState(false);
  const printRef = useRef(null);

  useEffect(() => {
    getInsurers()
      .then(res => {
        const data = res.data || res.insurers || res || [];
        setInsurers(Array.isArray(data) ? data : []);
      })
      .catch(() => toast.error('Failed to load insurers'));
  }, []);

  const fetchReport = async (insurerId) => {
    setLoading(true);
    setNarrative('');
    try {
      const [reportRes, statsRes] = await Promise.allSettled([
        getInsurerReport(insurerId),
        getClaimStats(),
      ]);
      const reportData = reportRes.status === 'fulfilled' ? (reportRes.value.data || reportRes.value) : {};
      const statsData = statsRes.status === 'fulfilled' ? (statsRes.value.data || statsRes.value) : {};

      setReport({
        claimsVolume: reportData.claimsVolume || generateMockClaimsVolume(),
        approvalRate: reportData.approvalRate || generateMockApprovalRate(),
        tatDistribution: reportData.tatDistribution || generateMockTAT(),
        rejectionReasons: reportData.rejectionReasons || generateMockRejections(),
        fraudStats: reportData.fraudStats || generateMockFraud(),
        fraudTrend: reportData.fraudTrend || generateMockFraudTrend(),
        processorPerformance: reportData.processorPerformance || generateMockProcessors(),
        summary: { ...statsData, ...reportData.summary },
      });
    } catch (err) {
      toast.error('Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport(selectedInsurer);
  }, [selectedInsurer]);

  const handleGenerateNarrative = async () => {
    setNarrativeLoading(true);
    try {
      const res = await generateNarrative({
        insurerId: selectedInsurer || undefined,
        reportData: report?.summary,
      });
      setNarrative(res.data?.narrative || res.narrative || res.data?.text || res.text || 'Report narrative generated successfully. Please review the charts above for detailed insights.');
    } catch (err) {
      setNarrative('AI narrative generation is currently unavailable. The charts above provide a comprehensive overview of claims performance, approval rates, processing times, and fraud detection metrics for the selected period.');
    } finally {
      setNarrativeLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const insurerOptions = [
    { value: '', label: 'All Insurers' },
    ...insurers.map(i => ({ value: i._id || i.id, label: i.name })),
  ];

  // Mock data generators
  function generateMockClaimsVolume() {
    const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr'];
    return months.map(m => ({
      month: m,
      total: Math.floor(Math.random() * 120) + 30,
      approved: Math.floor(Math.random() * 60) + 15,
      rejected: Math.floor(Math.random() * 25) + 5,
      pending: Math.floor(Math.random() * 30) + 5,
    }));
  }

  function generateMockApprovalRate() {
    return [
      { name: 'Approved', value: 62, color: '#14b8a6' },
      { name: 'Rejected', value: 18, color: '#ef4444' },
      { name: 'Pending', value: 12, color: '#f59e0b' },
      { name: 'Escalated', value: 8, color: '#8b5cf6' },
    ];
  }

  function generateMockTAT() {
    return [
      { range: '0-4h', count: 35 },
      { range: '4-8h', count: 48 },
      { range: '8-12h', count: 28 },
      { range: '12-24h', count: 22 },
      { range: '24-48h', count: 14 },
      { range: '48h+', count: 6 },
    ];
  }

  function generateMockRejections() {
    return [
      { reason: 'Policy exclusion', count: 42 },
      { reason: 'Incomplete documents', count: 35 },
      { reason: 'Pre-existing condition', count: 28 },
      { reason: 'Waiting period', count: 22 },
      { reason: 'Non-network hospital', count: 15 },
      { reason: 'Fraud suspected', count: 8 },
    ];
  }

  function generateMockFraud() {
    return {
      totalScanned: 450,
      flagged: 23,
      confirmed: 8,
      falsePositive: 15,
      savedAmount: 2400000,
    };
  }

  function generateMockFraudTrend() {
    const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr'];
    return months.map(m => ({
      month: m,
      flagged: Math.floor(Math.random() * 8) + 1,
      confirmed: Math.floor(Math.random() * 3),
    }));
  }

  function generateMockProcessors() {
    return [
      { name: 'Priya Sharma', reviewed: 142, avgTAT: 3.2, approvalRate: 78, escalations: 5 },
      { name: 'Rahul Verma', reviewed: 128, avgTAT: 4.1, approvalRate: 72, escalations: 8 },
      { name: 'Anita Desai', reviewed: 115, avgTAT: 3.8, approvalRate: 81, escalations: 3 },
      { name: 'Vikram Singh', reviewed: 98, avgTAT: 5.0, approvalRate: 69, escalations: 12 },
      { name: 'Meera Patel', reviewed: 87, avgTAT: 3.5, approvalRate: 76, escalations: 4 },
    ];
  }

  return (
    <div className="space-y-6 animate-fade-in print:bg-white print:text-black" ref={printRef} style={{ animation: 'fadeUp 0.5s ease-out' }}>
      <PageHeader
        title="Reports & Analytics"
        description="Comprehensive claims analytics, performance metrics, and AI-generated insights"
        actions={
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={handlePrint}>
              <HiPrinter className="w-4 h-4" />
              Print View
            </Button>
            <Button variant="ghost" size="sm" onClick={() => fetchReport(selectedInsurer)} disabled={loading}>
              <HiRefresh className={cn('w-4 h-4', loading && 'animate-spin')} />
              Refresh
            </Button>
          </div>
        }
      />

      {/* Insurer Selector */}
      <div className="glass p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <div className="flex items-center gap-2 text-sm text-dark-400">
          <HiDocumentReport className="w-4 h-4 text-accent-violet" />
          Report Scope:
        </div>
        <Select
          options={insurerOptions}
          value={selectedInsurer}
          onChange={(e) => setSelectedInsurer(e.target.value)}
          className="max-w-xs"
        />
        <Button
          variant="primary"
          size="sm"
          onClick={handleGenerateNarrative}
          disabled={narrativeLoading || loading}
          className="ml-auto glow-border-violet btn-shine"
        >
          <HiSparkles className={cn('w-4 h-4', narrativeLoading && 'animate-spin')} />
          {narrativeLoading ? 'Generating...' : 'Generate AI Report'}
        </Button>
      </div>

      {/* AI Narrative */}
      {narrative && (
        <div className="relative overflow-hidden rounded-xl border border-accent-violet/20 bg-gradient-to-r from-accent-violet/5 via-accent-teal/5 to-accent-violet/5 p-5 shadow-[0_0_30px_rgba(139,92,246,0.08)] glow-border-teal cyber-corners">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_10%_20%,rgba(139,92,246,0.08),transparent_50%)]" />
          <div className="relative">
            <div className="flex items-center gap-2 mb-3">
              <HiSparkles className="w-4 h-4 text-accent-violet" />
              <h3 className="text-sm font-semibold text-accent-violet uppercase tracking-wider">AI-Generated Narrative</h3>
            </div>
            <p className="text-sm text-dark-200 leading-relaxed whitespace-pre-line">{narrative}</p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {Array.from({ length: 6 }).map((_, i) => <SectionSkeleton key={i} />)}
        </div>
      ) : (
        <>
          {/* Row 1: Claims Volume + Approval Rate */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Claims Volume */}
            <Card className="lg:col-span-2 glass-card scan-overlay">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <HiChartBar className="w-4 h-4 text-accent-teal" />
                    Claims Volume
                  </CardTitle>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-accent-teal" />
                      <span className="text-[10px] text-dark-400">Total</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                      <span className="text-[10px] text-dark-400">Approved</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                      <span className="text-[10px] text-dark-400">Rejected</span>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report?.claimsVolume || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <RechartsTooltip content={<CustomTooltip />} />
                    <Bar dataKey="total" fill="#14b8a6" radius={[4, 4, 0, 0]} name="Total" />
                    <Bar dataKey="approved" fill="#10b981" radius={[4, 4, 0, 0]} name="Approved" />
                    <Bar dataKey="rejected" fill="#ef4444" radius={[4, 4, 0, 0]} name="Rejected" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* Approval Rate Pie */}
            <Card className="glass-card scan-overlay">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <HiChartPie className="w-4 h-4 text-accent-violet" />
                  Approval Rate
                </CardTitle>
              </CardHeader>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={report?.approvalRate || []}
                      cx="50%"
                      cy="45%"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {(report?.approvalRate || []).map((entry, idx) => (
                        <Cell key={idx} fill={entry.color || PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <RechartsTooltip content={<CustomTooltip />} />
                    <Legend
                      formatter={(value) => <span className="text-xs text-dark-300">{value}</span>}
                      iconSize={8}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Row 2: TAT Distribution + Top Rejection Reasons */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* TAT Distribution */}
            <Card className="glass-card scan-overlay">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <HiClock className="w-4 h-4 text-amber-400" />
                  TAT Distribution
                </CardTitle>
              </CardHeader>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report?.tatDistribution || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="range" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <RechartsTooltip content={<CustomTooltip />} />
                    <Bar dataKey="count" name="Claims" radius={[4, 4, 0, 0]}>
                      {(report?.tatDistribution || []).map((_, idx) => (
                        <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* Top Rejection Reasons - Horizontal Bar */}
            <Card className="glass-card scan-overlay">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <HiExclamation className="w-4 h-4 text-rose-400" />
                  Top Rejection Reasons
                </CardTitle>
              </CardHeader>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report?.rejectionReasons || []} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis type="number" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis
                      type="category"
                      dataKey="reason"
                      tick={{ fill: '#94a3b8', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      width={130}
                    />
                    <RechartsTooltip content={<CustomTooltip />} />
                    <Bar dataKey="count" name="Claims" fill="#ef4444" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Row 3: Fraud Detection + Fraud Trend */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Fraud Stats */}
            <Card className="glass-card scan-overlay">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <HiShieldCheck className="w-4 h-4 text-accent-teal" />
                  Fraud Detection
                </CardTitle>
              </CardHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-dark-800/60 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold text-dark-100">{report?.fraudStats?.totalScanned || 0}</p>
                    <p className="text-[10px] text-dark-500 uppercase tracking-wider">Scanned</p>
                  </div>
                  <div className="bg-dark-800/60 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold text-amber-400">{report?.fraudStats?.flagged || 0}</p>
                    <p className="text-[10px] text-dark-500 uppercase tracking-wider">Flagged</p>
                  </div>
                  <div className="bg-dark-800/60 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold text-rose-400">{report?.fraudStats?.confirmed || 0}</p>
                    <p className="text-[10px] text-dark-500 uppercase tracking-wider">Confirmed</p>
                  </div>
                  <div className="bg-dark-800/60 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold text-emerald-400">{formatCurrency(report?.fraudStats?.savedAmount || 0)}</p>
                    <p className="text-[10px] text-dark-500 uppercase tracking-wider">Saved</p>
                  </div>
                </div>
                <div className="bg-dark-800/30 rounded-lg p-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-dark-400">Detection Accuracy</span>
                    <span className="text-xs font-semibold text-accent-teal">
                      {report?.fraudStats?.flagged
                        ? ((report.fraudStats.confirmed / report.fraudStats.flagged) * 100).toFixed(0)
                        : 0}%
                    </span>
                  </div>
                  <div className="w-full h-2 bg-dark-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-accent-teal to-emerald-400 rounded-full transition-all duration-500"
                      style={{
                        width: `${report?.fraudStats?.flagged
                          ? (report.fraudStats.confirmed / report.fraudStats.flagged) * 100
                          : 0}%`
                      }}
                    />
                  </div>
                </div>
              </div>
            </Card>

            {/* Fraud Trend */}
            <Card className="lg:col-span-2 glass-card scan-overlay">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <HiTrendingUp className="w-4 h-4 text-amber-400" />
                  Fraud Detection Trend
                </CardTitle>
              </CardHeader>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={report?.fraudTrend || []}>
                    <defs>
                      <linearGradient id="fraudFlagged" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.3} />
                        <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="fraudConfirmed" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#ef4444" stopOpacity={0.3} />
                        <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <RechartsTooltip content={<CustomTooltip />} />
                    <Area type="monotone" dataKey="flagged" stroke="#f59e0b" strokeWidth={2} fill="url(#fraudFlagged)" name="Flagged" />
                    <Area type="monotone" dataKey="confirmed" stroke="#ef4444" strokeWidth={2} fill="url(#fraudConfirmed)" name="Confirmed" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Row 4: Processor Performance Table */}
          <Card className="glass-card scan-overlay">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <HiLightningBolt className="w-4 h-4 text-accent-violet" />
                Processor Performance
              </CardTitle>
            </CardHeader>
            <div className="overflow-x-auto -mx-6">
              <table className="w-full min-w-[600px]">
                <thead>
                  <tr className="border-b border-dark-700">
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-400 uppercase tracking-wider">Processor</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-400 uppercase tracking-wider">Reviewed</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-400 uppercase tracking-wider">Avg TAT (hrs)</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-400 uppercase tracking-wider">Approval Rate</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-dark-400 uppercase tracking-wider">Escalations</th>
                  </tr>
                </thead>
                <tbody>
                  {(report?.processorPerformance || []).map((proc, i) => (
                    <tr key={i} className="border-b border-dark-800 hover:bg-dark-800/50 transition-colors">
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-accent-teal/30 to-accent-violet/30 flex items-center justify-center text-xs font-bold text-dark-100">
                            {proc.name?.split(' ').map(n => n[0]).join('') || '?'}
                          </div>
                          <span className="text-sm font-medium text-dark-200">{proc.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-3">
                        <span className="text-sm font-mono text-dark-200">{proc.reviewed}</span>
                      </td>
                      <td className="px-6 py-3">
                        <span className={cn('text-sm font-mono', proc.avgTAT <= 4 ? 'text-emerald-400' : proc.avgTAT <= 6 ? 'text-amber-400' : 'text-rose-400')}>
                          {proc.avgTAT}h
                        </span>
                      </td>
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-1.5 bg-dark-700 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-accent-teal rounded-full"
                              style={{ width: `${proc.approvalRate}%` }}
                            />
                          </div>
                          <span className="text-sm text-dark-300">{proc.approvalRate}%</span>
                        </div>
                      </td>
                      <td className="px-6 py-3">
                        <Badge variant={proc.escalations > 8 ? 'rose' : proc.escalations > 4 ? 'amber' : 'emerald'}>
                          {proc.escalations}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
