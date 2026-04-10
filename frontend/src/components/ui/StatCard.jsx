import { cn } from '../../lib/utils';

export default function StatCard({ title, value, subtitle, icon: Icon, trend, trendUp, className }) {
  return (
    <div className={cn('glass-card p-5 group hover:bg-glass-medium transition-all duration-300', className)}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-dark-400">{title}</p>
          <p className="text-2xl font-bold text-dark-100 mt-1 text-gradient-teal">{value}</p>
          {subtitle && <p className="text-xs text-dark-500 mt-1">{subtitle}</p>}
          {trend !== undefined && (
            <p className={cn('text-xs mt-1 font-medium', trendUp ? 'text-emerald-400' : 'text-rose-400')}>
              {trendUp ? '+' : ''}{trend}%
            </p>
          )}
        </div>
        {Icon && (
          <div className="p-3 rounded-xl bg-gradient-to-br from-accent-teal/10 to-accent-violet/10 border border-white/[0.06] group-hover:shadow-glow-teal transition-all duration-300">
            <Icon className="w-5 h-5 text-accent-teal" />
          </div>
        )}
      </div>
    </div>
  );
}
