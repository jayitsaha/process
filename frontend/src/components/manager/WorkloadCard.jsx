import Avatar from '../ui/Avatar';
import Badge from '../ui/Badge';
import { cn } from '../../lib/utils';

function getLoadLevel(activeClaims, capacity = 15) {
  const pct = (activeClaims / capacity) * 100;
  if (pct >= 90) return { label: 'Overloaded', color: 'bg-rose-500', textColor: 'text-rose-400', variant: 'rose' };
  if (pct >= 70) return { label: 'Heavy', color: 'bg-amber-500', textColor: 'text-amber-400', variant: 'amber' };
  if (pct >= 40) return { label: 'Moderate', color: 'bg-teal-500', textColor: 'text-teal-400', variant: 'teal' };
  return { label: 'Light', color: 'bg-emerald-500', textColor: 'text-emerald-400', variant: 'emerald' };
}

export default function WorkloadCard({ processor, onClick, selected, onSelect }) {
  const {
    name,
    avatar,
    activeClaims = 0,
    preAuthLoad = 0,
    finalClaimLoad = 0,
    slaCritical = 0,
    avgReviewTime = 0,
    capacity = 15,
  } = processor;

  const load = getLoadLevel(activeClaims, capacity);
  const pct = Math.min(100, Math.round((activeClaims / capacity) * 100));

  return (
    <div
      className={cn(
        'glass-card cyber-corners p-5 cursor-pointer transition-all duration-300 hover:bg-glass-medium group',
        selected && 'ring-1 ring-accent-teal bg-glass-medium'
      )}
      onClick={() => onClick?.(processor)}
    >
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        {onSelect && (
          <input
            type="checkbox"
            checked={selected}
            onChange={(e) => { e.stopPropagation(); onSelect(processor); }}
            className="w-4 h-4 rounded border-dark-600 bg-dark-800 text-accent-teal focus:ring-accent-teal focus:ring-offset-0 cursor-pointer"
          />
        )}
        <Avatar name={name} src={avatar} size="md" />
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-semibold text-dark-100 truncate group-hover:text-accent-teal transition-colors">
            {name}
          </h4>
          <Badge variant={load.variant} className="mt-0.5">{load.label}</Badge>
        </div>
        <div className="text-right flex-shrink-0">
          <p className="text-xl font-bold text-dark-100">{activeClaims}</p>
          <p className="text-[10px] text-dark-500 uppercase tracking-wider">Active</p>
        </div>
      </div>

      {/* Load Bar */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs text-dark-400">Capacity</span>
          <span className={cn('text-xs font-semibold tabular-nums', load.textColor)}>{pct}%</span>
        </div>
        <div className="h-2 bg-dark-700 rounded-full overflow-hidden">
          <div
            className={cn('h-full rounded-full transition-all duration-700', load.color)}
            style={{
              width: `${pct}%`,
              boxShadow: load.variant === 'emerald' || load.variant === 'teal'
                ? '0 0 8px rgba(20,184,166,0.3)'
                : load.variant === 'amber'
                  ? '0 0 8px rgba(245,158,11,0.3)'
                  : '0 0 8px rgba(244,63,94,0.3)',
            }}
          />
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-3">
        <div className="text-center p-2 rounded-lg bg-dark-800/60">
          <p className="text-sm font-semibold text-dark-100">{preAuthLoad}</p>
          <p className="text-[10px] text-dark-500">Pre-Auth</p>
        </div>
        <div className="text-center p-2 rounded-lg bg-dark-800/60">
          <p className="text-sm font-semibold text-dark-100">{finalClaimLoad}</p>
          <p className="text-[10px] text-dark-500">Final</p>
        </div>
        <div className="text-center p-2 rounded-lg bg-dark-800/60">
          <p className={cn('text-sm font-semibold', slaCritical > 0 ? 'text-rose-400' : 'text-dark-100')}>
            {slaCritical}
          </p>
          <p className="text-[10px] text-dark-500">SLA-Crit</p>
        </div>
      </div>

      {/* Avg Review Time */}
      <div className="mt-3 flex items-center justify-between border-t border-dark-700 pt-3">
        <span className="text-xs text-dark-500">Avg Review Time</span>
        <span className="text-xs font-medium text-dark-300">
          {avgReviewTime > 60 ? `${Math.floor(avgReviewTime / 60)}h ${avgReviewTime % 60}m` : `${avgReviewTime}m`}
        </span>
      </div>
    </div>
  );
}
