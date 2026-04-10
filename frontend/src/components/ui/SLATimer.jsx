import { useState, useEffect } from 'react';
import { cn } from '../../lib/utils';

export default function SLATimer({ deadline, isBreached }) {
  const [remaining, setRemaining] = useState(null);

  useEffect(() => {
    if (!deadline || isBreached) return;
    const update = () => {
      const diff = new Date(deadline) - new Date();
      setRemaining(Math.max(0, diff));
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [deadline, isBreached]);

  if (isBreached) {
    return <span className="text-xs font-medium text-rose-400 bg-rose-500/20 px-2 py-0.5 rounded-full animate-pulse">SLA BREACHED</span>;
  }

  if (remaining === null) return null;

  const minutes = Math.floor(remaining / 60000);
  const seconds = Math.floor((remaining % 60000) / 1000);
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  const color = remaining <= 0
    ? 'text-rose-400 bg-rose-500/20'
    : remaining < 15 * 60000
    ? 'text-amber-400 bg-amber-500/20'
    : 'text-emerald-400 bg-emerald-500/20';

  return (
    <span className={cn('text-xs font-mono font-medium px-2 py-0.5 rounded-full', color)}>
      {hours > 0 ? `${hours}h ${mins}m` : `${mins}m ${seconds}s`}
    </span>
  );
}
