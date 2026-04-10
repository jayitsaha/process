import { HiExclamation, HiShieldCheck, HiShieldExclamation } from 'react-icons/hi';
import Badge from '../ui/Badge';
import Skeleton from '../ui/Skeleton';
import FraudScoreGauge from './FraudScoreGauge';
import { cn } from '../../lib/utils';

const riskColors = {
  critical: { badge: 'rose', bg: 'bg-rose-500/10 border-rose-500/20' },
  high: { badge: 'amber', bg: 'bg-amber-500/10 border-amber-500/20' },
  medium: { badge: 'orange', bg: 'bg-orange-500/10 border-orange-500/20' },
  low: { badge: 'teal', bg: 'bg-teal-500/10 border-teal-500/20' },
  minimal: { badge: 'emerald', bg: 'bg-emerald-500/10 border-emerald-500/20' },
};

function getRiskLevel(score) {
  if (score >= 80) return 'critical';
  if (score >= 60) return 'high';
  if (score >= 40) return 'medium';
  if (score >= 20) return 'low';
  return 'minimal';
}

function RuleItem({ rule }) {
  const severity = rule.severity || rule.level || 'medium';
  const sevConfig = {
    high: { color: 'text-rose-400', bg: 'bg-rose-500/10', icon: '!!' },
    medium: { color: 'text-amber-400', bg: 'bg-amber-500/10', icon: '!' },
    low: { color: 'text-teal-400', bg: 'bg-teal-500/10', icon: 'i' },
  };
  const cfg = sevConfig[severity] || sevConfig.medium;

  return (
    <div className="flex items-start gap-3 px-3 py-2.5 rounded-lg border border-dark-700 hover:bg-dark-800/50 transition-colors">
      <div className={cn('w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5', cfg.bg, cfg.color)}>
        {cfg.icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm text-dark-200 font-medium">{rule.name || rule.rule || rule.title}</span>
          <Badge variant={severity === 'high' ? 'rose' : severity === 'medium' ? 'amber' : 'teal'} className="text-[10px]">
            {severity.toUpperCase()}
          </Badge>
        </div>
        {(rule.description || rule.detail || rule.reason) && (
          <p className="text-xs text-dark-400 mt-0.5">
            {rule.description || rule.detail || rule.reason}
          </p>
        )}
        {rule.evidence && (
          <p className="text-[11px] text-dark-500 mt-1 font-mono bg-dark-800 px-2 py-1 rounded">
            {rule.evidence}
          </p>
        )}
      </div>
      {rule.score != null && (
        <span className={cn('text-xs font-mono font-bold flex-shrink-0', cfg.color)}>
          +{rule.score}
        </span>
      )}
    </div>
  );
}

export default function FraudShieldResults({ data, loading }) {
  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex justify-center"><Skeleton className="h-24 w-40" /></div>
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-12">
        <p className="text-sm text-dark-500">Fraud analysis not available yet</p>
        <p className="text-xs text-dark-600 mt-1">Results will appear once AI processing completes</p>
      </div>
    );
  }

  const score = data.riskScore ?? data.score ?? data.fraudScore ?? 0;
  const riskLevel = data.riskLevel || getRiskLevel(score);
  const rules = data.triggeredRules || data.rules || data.flags || [];
  const config = riskColors[riskLevel] || riskColors.medium;

  return (
    <div className="space-y-5">
      {/* Gauge + Level */}
      <div className="flex flex-col items-center">
        <FraudScoreGauge score={score} size={180} />
      </div>

      {/* Risk Level Badge */}
      <div className="flex justify-center">
        <div className={cn('px-4 py-2 rounded-lg border flex items-center gap-2', config.bg)}>
          {score >= 60 ? (
            <HiExclamation className="w-4 h-4 text-amber-400" />
          ) : (
            <HiShieldCheck className="w-4 h-4 text-emerald-400" />
          )}
          <span className="text-sm font-medium text-dark-200">
            Risk Level: <span className="font-bold capitalize">{riskLevel}</span>
          </span>
        </div>
      </div>

      {/* Summary */}
      {data.summary && (
        <div className="glass p-4">
          <p className="text-sm text-dark-300 leading-relaxed">{data.summary}</p>
        </div>
      )}

      {/* Triggered Rules */}
      {rules.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-dark-200 mb-3 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
            Triggered Rules
            <Badge variant="rose">{rules.length}</Badge>
          </h4>
          <div className="space-y-2">
            {rules.map((rule, i) => (
              <RuleItem key={i} rule={rule} />
            ))}
          </div>
        </div>
      )}

      {/* No rules triggered */}
      {rules.length === 0 && score < 20 && (
        <div className="text-center py-6 glass">
          <HiShieldCheck className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
          <p className="text-sm text-dark-300">No fraud indicators detected</p>
          <p className="text-xs text-dark-500 mt-1">This claim appears clean</p>
        </div>
      )}
    </div>
  );
}
