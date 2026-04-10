import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, Cell
} from 'recharts';
import {
  HiRefresh, HiLightningBolt, HiClock, HiShieldCheck,
  HiTrendingUp, HiChartBar, HiExclamation, HiChevronRight,
  HiArrowNarrowRight, HiCheckCircle, HiDocumentText
} from 'react-icons/hi';
import { getClaimStats, getSLAStatus } from '../../api/claims';
import client from '../../api/client';
import PageHeader from '../../components/layout/PageHeader';
import Card, { CardHeader, CardTitle } from '../../components/ui/Card';
import StatCard from '../../components/ui/StatCard';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Skeleton, { SkeletonCard } from '../../components/ui/Skeleton';
import { cn } from '../../lib/utils';

const getPipelineData = () => client.get('/claims/pipeline').then(r => r.data);

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-dark-800 border border-dark-600 rounded-lg px-3 py-2 shadow-xl">
      <p className="text-xs text-dark-400 mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} className="text-sm font-medium" style={{ color: p.color }}>
          {p.name}: {p.value}{p.unit || ''}
        </p>
      ))}
    </div>
  );
};

const PIPELINE_STAGES = [
  { key: 'intake', label: 'Intake', icon: HiDocumentText, color: 'from-gray-500 to-gray-600', textColor: 'text-gray-400' },
  { key: 'ai_processing', label: 'AI Processing', icon: HiLightningBolt, color: 'from-blue-500 to-blue-600', textColor: 'text-blue-400' },
  { key: 'ready_for_review', label: 'Ready for Review', icon: HiCheckCircle, color: 'from-teal-500 to-teal-600', textColor: 'text-teal-400' },
  { key: 'in_review', label: 'In Review', icon: HiShieldCheck, color: 'from-indigo-500 to-indigo-600', textColor: 'text-indigo-400' },
  { key: 'query_raised', label: 'Query Raised', icon: HiExclamation, color: 'from-yellow-500 to-yellow-600', textColor: 'text-yellow-400' },
  { key: 'approved', label: 'Approved', icon: HiCheckCircle, color: 'from-emerald-500 to-emerald-600', textColor: 'text-emerald-400' },
];

const AI_ENGINES = [
  { key: 'omniOCR', label: 'OmniOCR', color: '#14b8a6' },
  { key: 'policyBrain', label: 'PolicyBrain', color: '#8b5cf6' },
  { key: 'fraudShield', label: 'FraudShield', color: '#f59e0b' },
  { key: 'medAssist', label: 'MedAssist', color: '#3b82f6' },
];

function SLAGauge({ percentage }) {
  const radius = 60;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;
  const gaugeColor = percentage >= 90 ? '#14b8a6' : percentage >= 70 ? '#f59e0b' : '#ef4444';

  return (
    <div className="relative flex items-center justify-center">
      <svg width="160" height="160" viewBox="0 0 160 160" className="-rotate-90">
        {/* Background arc */}
        <circle
          cx="80" cy="80" r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.05)"
          strokeWidth="12"
          strokeLinecap="round"
        />
        {/* Foreground arc */}
        <circle
          cx="80" cy="80" r={radius}
          fill="none"
          stroke={gaugeColor}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-all duration-1000 ease-out"
          style={{ filter: `drop-shadow(0 0 8px ${gaugeColor}40)` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold text-dark-100">{percentage}%</span>
        <span className="text-xs text-dark-400 mt-0.5">SLA Compliance</span>
      </div>
    </div>
  );
}

export default function PipelineDashboardPage() {
  const [pipeline, setPipeline] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [pipelineRes, statsRes, slaRes] = await Promise.allSettled([
        getPipelineData(),
        getClaimStats(),
        getSLAStatus(),
      ]);

      const pipeData = pipelineRes.status === 'fulfilled' ? (pipelineRes.value.data || pipelineRes.value) : {};
      const statsData = statsRes.status === 'fulfilled' ? (statsRes.value.data || statsRes.value) : {};
      const slaData = slaRes.status === 'fulfilled' ? (slaRes.value.data || slaRes.value) : {};

      setPipeline({
        stages: pipeData.stages || generateMockStages(),
        slaCompliance: slaData.compliance || pipeData.slaCompliance || statsData.slaCompliance || 87,
        avgTATByPhase: pipeData.avgTATByPhase || generateMockTATPhases(),
        aiEngines: pipeData.aiEngines || generateMockAIEngines(),
        todayThroughput: pipeData.todayThroughput || statsData.completedToday || 42,
        historicalAvg: pipeData.historicalAvg || 38,
        totalActive: pipeData.totalActive || statsData.activeClaims || 156,
        slaBreaches: slaData.breaches || pipeData.slaBreaches || 4,
        slaWarnings: slaData.warnings || pipeData.slaWarnings || 12,
      });
      setLastUpdated(new Date());
    } catch (err) {
      toast.error('Failed to load pipeline data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000); // Refresh every 30s
    return () => clearInterval(interval);
  }, [fetchData]);

  function generateMockStages() {
    return {
      intake: 18,
      ai_processing: 12,
      ready_for_review: 34,
      in_review: 22,
      query_raised: 15,
      approved: 55,
    };
  }

  function generateMockTATPhases() {
    return [
      { phase: 'Intake', avgHours: 1.2 },
      { phase: 'AI Processing', avgHours: 0.5 },
      { phase: 'Processor Review', avgHours: 4.8 },
      { phase: 'Query Resolution', avgHours: 12.3 },
      { phase: 'Decision', avgHours: 2.1 },
      { phase: 'Settlement', avgHours: 6.4 },
    ];
  }

  function generateMockAIEngines() {
    return [
      { engine: 'OmniOCR', avgLatency: 2.3, errorRate: 1.2, processed: 1245, successRate: 98.8 },
      { engine: 'PolicyBrain', avgLatency: 3.8, errorRate: 0.8, processed: 1180, successRate: 99.2 },
      { engine: 'FraudShield', avgLatency: 1.5, errorRate: 2.1, processed: 1245, successRate: 97.9 },
      { engine: 'MedAssist', avgLatency: 4.2, errorRate: 1.5, processed: 980, successRate: 98.5 },
    ];
  }

  const stages = pipeline?.stages || {};
  const maxStageCount = Math.max(...Object.values(stages), 1);

  return (
    <div className="space-y-6 animate-fade-in" style={{ animation: 'fadeUp 0.5s ease-out' }}>
      <PageHeader
        title="Pipeline Dashboard"
        description="Real-time claims pipeline visualization and AI engine performance"
        actions={
          <div className="flex items-center gap-3">
            {lastUpdated && (
              <span className="text-xs text-dark-500">
                Updated {lastUpdated.toLocaleTimeString('en-IN')}
              </span>
            )}
            <Button variant="ghost" size="sm" onClick={fetchData} disabled={loading}>
              <HiRefresh className={cn('w-4 h-4', loading && 'animate-spin')} />
              Refresh
            </Button>
          </div>
        }
      />

      {/* Top Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
        ) : (
          <>
            <StatCard title="Active Claims" value={pipeline?.totalActive || 0} icon={HiDocumentText} subtitle="In pipeline" />
            <StatCard title="SLA Breaches" value={pipeline?.slaBreaches || 0} icon={HiExclamation} subtitle="Requires attention" className={pipeline?.slaBreaches > 0 ? 'border-rose-500/20' : ''} />
            <StatCard title="SLA Warnings" value={pipeline?.slaWarnings || 0} icon={HiClock} subtitle="Approaching deadline" className={pipeline?.slaWarnings > 5 ? 'border-amber-500/20' : ''} />
            <StatCard
              title="Today's Throughput"
              value={pipeline?.todayThroughput || 0}
              icon={HiTrendingUp}
              subtitle={`vs ${pipeline?.historicalAvg || 0} avg`}
              trend={pipeline?.todayThroughput && pipeline?.historicalAvg ? (((pipeline.todayThroughput - pipeline.historicalAvg) / pipeline.historicalAvg) * 100).toFixed(0) : 0}
              trendUp={(pipeline?.todayThroughput || 0) >= (pipeline?.historicalAvg || 0)}
            />
          </>
        )}
      </div>

      {/* Pipeline Funnel + SLA Gauge */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Pipeline Flow */}
        <div className="lg:col-span-3 glass p-6 scan-overlay">
          <h3 className="text-sm font-semibold text-dark-200 uppercase tracking-wider mb-5 flex items-center gap-2">
            <HiChartBar className="w-4 h-4 text-accent-teal" />
            Claims Pipeline
          </h3>
          {loading ? (
            <div className="space-y-4">
              {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-14" />)}
            </div>
          ) : (
            <div className="space-y-3">
              {PIPELINE_STAGES.map((stage, idx) => {
                const count = stages[stage.key] || 0;
                const barWidth = maxStageCount > 0 ? (count / maxStageCount) * 100 : 0;
                const Icon = stage.icon;
                return (
                  <div key={stage.key} className="group">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2 w-40 flex-shrink-0">
                        <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center bg-gradient-to-br', stage.color, 'bg-opacity-20')}>
                          <Icon className="w-4 h-4 text-white/80" />
                        </div>
                        <span className="text-xs font-medium text-dark-300 truncate">{stage.label}</span>
                      </div>
                      <div className="flex-1 h-10 bg-dark-800/60 rounded-lg overflow-hidden relative">
                        <div
                          className={cn('h-full bg-gradient-to-r rounded-lg transition-all duration-1000 ease-out relative', stage.color)}
                          style={{ width: `${Math.max(barWidth, 3)}%`, opacity: 0.6 }}
                        >
                          <div className="absolute inset-0 bg-gradient-to-r from-transparent to-white/5" />
                        </div>
                        <div className="absolute inset-0 flex items-center px-3">
                          <span className="text-sm font-bold text-dark-100">{count}</span>
                          <span className="text-xs text-dark-400 ml-1.5">claims</span>
                        </div>
                      </div>
                      {idx < PIPELINE_STAGES.length - 1 && (
                        <HiArrowNarrowRight className="w-4 h-4 text-dark-600 flex-shrink-0 hidden lg:block" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* SLA Gauge */}
        <Card className="flex flex-col items-center justify-center glass-card" style={{ boxShadow: '0 0 20px rgba(20,184,166,0.08)' }}>
          <CardHeader className="w-full">
            <CardTitle className="flex items-center gap-2 text-center justify-center">
              <HiShieldCheck className="w-4 h-4 text-accent-teal" />
              SLA Status
            </CardTitle>
          </CardHeader>
          {loading ? (
            <Skeleton className="w-40 h-40 rounded-full" />
          ) : (
            <>
              <SLAGauge percentage={pipeline?.slaCompliance || 0} />
              <div className="mt-4 w-full space-y-2">
                <div className="flex items-center justify-between px-2">
                  <span className="text-xs text-dark-500">On Track</span>
                  <Badge variant="emerald">{(pipeline?.totalActive || 0) - (pipeline?.slaBreaches || 0) - (pipeline?.slaWarnings || 0)}</Badge>
                </div>
                <div className="flex items-center justify-between px-2">
                  <span className="text-xs text-dark-500">At Risk</span>
                  <Badge variant="amber">{pipeline?.slaWarnings || 0}</Badge>
                </div>
                <div className="flex items-center justify-between px-2">
                  <span className="text-xs text-dark-500">Breached</span>
                  <Badge variant="rose">{pipeline?.slaBreaches || 0}</Badge>
                </div>
              </div>
            </>
          )}
        </Card>
      </div>

      {/* Row 2: Avg TAT by Phase + AI Engine Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Avg TAT by Phase */}
        <Card className="glass-card scan-overlay">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HiClock className="w-4 h-4 text-amber-400" />
              Average TAT by Phase
            </CardTitle>
          </CardHeader>
          {loading ? (
            <Skeleton className="h-64" />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={pipeline?.avgTATByPhase || []} margin={{ bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis
                    dataKey="phase"
                    tick={{ fill: '#64748b', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                    angle={-20}
                    textAnchor="end"
                  />
                  <YAxis
                    tick={{ fill: '#64748b', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    label={{ value: 'Hours', angle: -90, position: 'insideLeft', style: { fill: '#64748b', fontSize: 10 } }}
                  />
                  <RechartsTooltip content={<CustomTooltip />} />
                  <Bar dataKey="avgHours" name="Avg Hours" radius={[4, 4, 0, 0]}>
                    {(pipeline?.avgTATByPhase || []).map((entry, idx) => (
                      <Cell
                        key={idx}
                        fill={entry.avgHours > 6 ? '#ef4444' : entry.avgHours > 3 ? '#f59e0b' : '#14b8a6'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        {/* AI Engine Performance */}
        <Card className="glass-card cyber-corners">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HiLightningBolt className="w-4 h-4 text-accent-violet" />
              AI Engine Performance
            </CardTitle>
          </CardHeader>
          {loading ? (
            <div className="space-y-4">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16" />)}
            </div>
          ) : (
            <div className="space-y-3">
              {(pipeline?.aiEngines || []).map((engine, idx) => {
                const engineConf = AI_ENGINES.find(e => e.key === engine.engine?.toLowerCase().replace(/\s/g, '')) || AI_ENGINES[idx];
                return (
                  <div key={engine.engine || idx} className="bg-dark-800/50 rounded-lg p-3.5 hover:bg-dark-800 transition-colors">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: engineConf?.color || '#14b8a6' }}
                        />
                        <span className="text-sm font-medium text-dark-200">{engine.engine}</span>
                      </div>
                      <span className="text-xs text-dark-500">{engine.processed?.toLocaleString('en-IN') || 0} processed</span>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <p className="text-[10px] text-dark-500 uppercase">Avg Latency</p>
                        <p className={cn('text-sm font-mono font-semibold', engine.avgLatency <= 3 ? 'text-emerald-400' : engine.avgLatency <= 5 ? 'text-amber-400' : 'text-rose-400')}>
                          {engine.avgLatency}s
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-dark-500 uppercase">Error Rate</p>
                        <p className={cn('text-sm font-mono font-semibold', engine.errorRate <= 1 ? 'text-emerald-400' : engine.errorRate <= 2 ? 'text-amber-400' : 'text-rose-400')}>
                          {engine.errorRate}%
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-dark-500 uppercase">Success</p>
                        <p className="text-sm font-mono font-semibold text-accent-teal">{engine.successRate}%</p>
                      </div>
                    </div>
                    {/* Mini success bar */}
                    <div className="mt-2 w-full h-1 bg-dark-700 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${engine.successRate || 0}%`,
                          backgroundColor: engineConf?.color || '#14b8a6',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Throughput Comparison */}
      <Card className="glass-card">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <HiTrendingUp className="w-4 h-4 text-accent-teal" />
              Today's Throughput vs Historical Average
            </CardTitle>
          </div>
        </CardHeader>
        {loading ? (
          <Skeleton className="h-20" />
        ) : (
          <div className="flex items-center gap-6">
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-dark-300">Today</span>
                <span className="text-sm font-bold text-accent-teal">{pipeline?.todayThroughput || 0} claims</span>
              </div>
              <div className="w-full h-4 bg-dark-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-accent-teal to-emerald-400 rounded-full transition-all duration-1000"
                  style={{ width: `${Math.min(((pipeline?.todayThroughput || 0) / Math.max(pipeline?.historicalAvg || 1, pipeline?.todayThroughput || 1)) * 100, 100)}%` }}
                />
              </div>
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-dark-300">Historical Avg</span>
                <span className="text-sm font-bold text-dark-400">{pipeline?.historicalAvg || 0} claims</span>
              </div>
              <div className="w-full h-4 bg-dark-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-dark-500 to-dark-400 rounded-full transition-all duration-1000"
                  style={{ width: `${Math.min(((pipeline?.historicalAvg || 0) / Math.max(pipeline?.historicalAvg || 1, pipeline?.todayThroughput || 1)) * 100, 100)}%` }}
                />
              </div>
            </div>
            <div className="text-center flex-shrink-0 px-4">
              {(pipeline?.todayThroughput || 0) >= (pipeline?.historicalAvg || 0) ? (
                <div className="flex flex-col items-center">
                  <HiTrendingUp className="w-6 h-6 text-emerald-400" />
                  <span className="text-xs text-emerald-400 font-semibold mt-1">
                    +{(((pipeline?.todayThroughput || 0) - (pipeline?.historicalAvg || 0)) / Math.max(pipeline?.historicalAvg || 1, 1) * 100).toFixed(0)}%
                  </span>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <HiTrendingUp className="w-6 h-6 text-rose-400 rotate-180" />
                  <span className="text-xs text-rose-400 font-semibold mt-1">
                    {(((pipeline?.todayThroughput || 0) - (pipeline?.historicalAvg || 0)) / Math.max(pipeline?.historicalAvg || 1, 1) * 100).toFixed(0)}%
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
