import { useMemo } from 'react';
import { cn } from '../../lib/utils';

function getScoreConfig(score) {
  if (score >= 80) return { color: '#f43f5e', label: 'Critical', gradient: 'from-rose-600 to-rose-400', textColor: 'text-rose-400' };
  if (score >= 60) return { color: '#f59e0b', label: 'High', gradient: 'from-amber-600 to-amber-400', textColor: 'text-amber-400' };
  if (score >= 40) return { color: '#f97316', label: 'Medium', gradient: 'from-orange-600 to-orange-400', textColor: 'text-orange-400' };
  if (score >= 20) return { color: '#14b8a6', label: 'Low', gradient: 'from-teal-600 to-teal-400', textColor: 'text-teal-400' };
  return { color: '#10b981', label: 'Minimal', gradient: 'from-emerald-600 to-emerald-400', textColor: 'text-emerald-400' };
}

export default function FraudScoreGauge({ score = 0, size = 160 }) {
  const config = useMemo(() => getScoreConfig(score), [score]);

  const radius = (size - 20) / 2;
  const circumference = Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;
  const center = size / 2;

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size / 2 + 20 }}>
        <svg width={size} height={size / 2 + 20} viewBox={`0 0 ${size} ${size / 2 + 20}`}>
          {/* Background arc */}
          <path
            d={`M 10 ${center} A ${radius} ${radius} 0 0 1 ${size - 10} ${center}`}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="12"
            strokeLinecap="round"
          />
          {/* Score arc */}
          <path
            d={`M 10 ${center} A ${radius} ${radius} 0 0 1 ${size - 10} ${center}`}
            fill="none"
            stroke={config.color}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            style={{
              filter: `drop-shadow(0 0 8px ${config.color}40)`,
              transition: 'stroke-dashoffset 1s ease-out',
            }}
          />
          {/* Tick marks */}
          {[0, 20, 40, 60, 80, 100].map((tick) => {
            const angle = Math.PI - (tick / 100) * Math.PI;
            const x1 = center + (radius - 18) * Math.cos(angle);
            const y1 = center - (radius - 18) * Math.sin(angle);
            const x2 = center + (radius - 10) * Math.cos(angle);
            const y2 = center - (radius - 10) * Math.sin(angle);
            return (
              <line
                key={tick}
                x1={x1} y1={y1} x2={x2} y2={y2}
                stroke="rgba(255,255,255,0.15)"
                strokeWidth="1"
              />
            );
          })}
        </svg>
        {/* Center score */}
        <div className="absolute inset-0 flex flex-col items-center justify-end pb-1">
          <span className={cn('text-3xl font-bold font-mono', config.textColor)}>
            {score}
          </span>
        </div>
      </div>
      <span className={cn(
        'mt-1 px-3 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider',
        `bg-gradient-to-r ${config.gradient} text-white`
      )}>
        {config.label} Risk
      </span>
    </div>
  );
}
