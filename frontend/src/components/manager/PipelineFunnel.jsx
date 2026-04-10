import { cn } from '../../lib/utils';

const STAGES = [
  { key: 'intake', label: 'Intake', color: 'from-blue-500 to-blue-600', iconBg: 'bg-blue-500/20' },
  { key: 'aiProcessing', label: 'AI Processing', color: 'from-violet-500 to-violet-600', iconBg: 'bg-violet-500/20' },
  { key: 'readyForReview', label: 'Ready for Review', color: 'from-teal-500 to-teal-600', iconBg: 'bg-teal-500/20' },
  { key: 'inReview', label: 'In Review', color: 'from-indigo-500 to-indigo-600', iconBg: 'bg-indigo-500/20' },
  { key: 'decided', label: 'Decided', color: 'from-emerald-500 to-emerald-600', iconBg: 'bg-emerald-500/20' },
];

export default function PipelineFunnel({ data = {}, title = 'Claims Pipeline' }) {
  const values = STAGES.map(s => data[s.key] || 0);
  const maxVal = Math.max(...values, 1);

  return (
    <div className="glass-card p-5">
      <h3 className="text-sm font-medium text-dark-300 mb-5">{title}</h3>
      <div className="space-y-3">
        {STAGES.map((stage, index) => {
          const count = data[stage.key] || 0;
          const widthPct = Math.max(12, (count / maxVal) * 100);
          const conversionRate = index > 0 && values[index - 1] > 0
            ? Math.round((count / values[index - 1]) * 100)
            : null;

          return (
            <div key={stage.key}>
              {/* Conversion arrow */}
              {conversionRate !== null && (
                <div className="flex items-center gap-2 ml-4 mb-1.5">
                  <div className="w-px h-3 bg-dark-600" />
                  <span className="text-[10px] text-dark-500">{conversionRate}% flow-through</span>
                </div>
              )}
              <div className="flex items-center gap-3">
                {/* Stage number */}
                <div className={cn('w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0 bg-gradient-to-br', stage.color)}>
                  {index + 1}
                </div>
                {/* Bar */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-dark-400">{stage.label}</span>
                    <span className="text-sm font-bold text-dark-100 tabular-nums">{count}</span>
                  </div>
                  <div className="h-6 bg-dark-700/50 rounded-lg overflow-hidden relative">
                    <div
                      className={cn('h-full rounded-lg bg-gradient-to-r transition-all duration-700 relative overflow-hidden', stage.color)}
                      style={{ width: `${widthPct}%` }}
                    >
                      {/* Shimmer effect */}
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full animate-[shimmer_3s_infinite]" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Summary row */}
      <div className="mt-5 pt-4 border-t border-dark-700 flex items-center justify-between">
        <span className="text-xs text-dark-500">Total in pipeline</span>
        <span className="text-lg font-bold text-dark-100">
          {values.reduce((s, v) => s + v, 0)}
        </span>
      </div>
    </div>
  );
}
