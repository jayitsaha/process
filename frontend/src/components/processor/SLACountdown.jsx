import useSLATimer from '../../hooks/useSLATimer';
import { cn } from '../../lib/utils';

const urgencyStyles = {
  breached: {
    bg: 'bg-rose-500/20 border-rose-500/40',
    text: 'text-rose-400',
    glow: 'shadow-[0_0_20px_rgba(244,63,94,0.3)]',
    ring: 'ring-rose-500/30',
  },
  critical: {
    bg: 'bg-amber-500/20 border-amber-500/40',
    text: 'text-amber-400',
    glow: 'shadow-[0_0_15px_rgba(245,158,11,0.25)]',
    ring: 'ring-amber-500/30',
  },
  warning: {
    bg: 'bg-amber-500/10 border-amber-500/20',
    text: 'text-amber-300',
    glow: '',
    ring: 'ring-amber-500/20',
  },
  safe: {
    bg: 'bg-emerald-500/10 border-emerald-500/20',
    text: 'text-emerald-400',
    glow: '',
    ring: 'ring-emerald-500/20',
  },
};

export default function SLACountdown({ deadline, size = 'md', showLabel = true }) {
  const { formatted, shortFormatted, isBreached, urgency } = useSLATimer(deadline);
  const style = urgencyStyles[urgency];

  if (!deadline) return null;

  if (size === 'sm') {
    return (
      <span className={cn('inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium border', style.bg, style.text)}>
        {isBreached && (
          <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
        )}
        {isBreached ? 'BREACHED' : shortFormatted}
      </span>
    );
  }

  return (
    <div className={cn(
      'inline-flex items-center gap-3 px-4 py-2 rounded-lg border ring-1',
      style.bg, style.ring, style.glow,
      isBreached && 'animate-pulse'
    )}>
      {showLabel && (
        <span className="text-xs text-dark-400 uppercase tracking-wider font-medium">SLA</span>
      )}
      <span className={cn('text-lg font-mono font-bold tracking-widest', style.text)}>
        {isBreached ? 'BREACHED' : formatted}
      </span>
      {urgency === 'critical' && (
        <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
      )}
    </div>
  );
}
