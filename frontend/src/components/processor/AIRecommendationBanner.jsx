import { HiCheckCircle, HiExclamation, HiXCircle, HiLightningBolt } from 'react-icons/hi';
import { cn } from '../../lib/utils';
import { formatCurrency } from '../../lib/formatters';

const verdictConfig = {
  approve: {
    gradient: 'from-emerald-600/30 via-emerald-500/20 to-teal-600/30',
    border: 'border-emerald-500/30',
    icon: HiCheckCircle,
    iconColor: 'text-emerald-400',
    glow: 'shadow-[0_0_30px_rgba(16,185,129,0.15)]',
  },
  review: {
    gradient: 'from-amber-600/30 via-amber-500/20 to-orange-600/30',
    border: 'border-amber-500/30',
    icon: HiExclamation,
    iconColor: 'text-amber-400',
    glow: 'shadow-[0_0_30px_rgba(245,158,11,0.15)]',
  },
  reject: {
    gradient: 'from-rose-600/30 via-rose-500/20 to-red-600/30',
    border: 'border-rose-500/30',
    icon: HiXCircle,
    iconColor: 'text-rose-400',
    glow: 'shadow-[0_0_30px_rgba(244,63,94,0.15)]',
  },
};

function getVerdictType(verdict) {
  if (!verdict) return 'review';
  const v = verdict.toLowerCase();
  if (v.includes('approve') || v.includes('accept')) return 'approve';
  if (v.includes('reject') || v.includes('deny') || v.includes('decline')) return 'reject';
  return 'review';
}

export default function AIRecommendationBanner({ aiResult }) {
  if (!aiResult) return null;

  const type = getVerdictType(aiResult.verdict);
  const config = verdictConfig[type];
  const Icon = config.icon;

  const verdictText = type === 'approve' && aiResult.approvedAmount
    ? `APPROVE ${formatCurrency(aiResult.approvedAmount)}`
    : type === 'reject'
      ? 'REJECT'
      : 'REVIEW CAREFULLY';

  // Normalize confidence to 0-100 range
  const rawConfidence = aiResult.confidence ?? aiResult.confidenceScore;
  const confidence = rawConfidence != null ? (rawConfidence <= 1 ? Math.round(rawConfidence * 100) : Math.round(rawConfidence)) : null;

  return (
    <div className={cn(
      'relative overflow-hidden rounded-xl border p-4',
      `bg-gradient-to-r ${config.gradient}`,
      config.border,
      config.glow,
      'backdrop-blur-sm',
    )}>
      {/* Decorative background */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_50%,rgba(255,255,255,0.05),transparent_70%)]" />

      <div className="relative flex items-center gap-4">
        <div className={cn('p-2 rounded-lg bg-dark-900/40', config.iconColor)}>
          <Icon className="w-7 h-7" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <span className={cn('text-lg font-bold tracking-wide', config.iconColor)}>
              {verdictText}
            </span>
            <div className="flex items-center gap-1.5">
              <HiLightningBolt className="w-3.5 h-3.5 text-accent-violet" />
              <span className="text-xs text-dark-400">AI Recommendation</span>
            </div>
          </div>
          {aiResult.summary && (
            <p className="text-sm text-dark-300 mt-1 line-clamp-2">{aiResult.summary}</p>
          )}
        </div>

        {confidence != null && (
          <div className="flex flex-col items-center flex-shrink-0">
            <div className="relative w-12 h-12">
              <svg className="w-12 h-12 -rotate-90" viewBox="0 0 36 36">
                <circle cx="18" cy="18" r="14" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="3" />
                <circle
                  cx="18" cy="18" r="14" fill="none"
                  stroke={type === 'approve' ? '#10b981' : type === 'reject' ? '#f43f5e' : '#f59e0b'}
                  strokeWidth="3"
                  strokeDasharray={`${confidence * 0.88} 88`}
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-dark-200">
                {Math.round(confidence)}%
              </span>
            </div>
            <span className="text-[10px] text-dark-500 mt-0.5">Confidence</span>
          </div>
        )}
      </div>
    </div>
  );
}
