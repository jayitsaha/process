import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

const DEFAULT_COLORS = [
  '#14b8a6', '#8b5cf6', '#f59e0b', '#f43f5e', '#3b82f6',
  '#10b981', '#f97316', '#6366f1', '#ec4899', '#a3e635',
];

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0];
  return (
    <div className="bg-dark-800 border border-dark-600 rounded-lg px-4 py-3 shadow-xl">
      <div className="flex items-center gap-2 text-sm">
        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.payload.color || d.color }} />
        <span className="text-dark-300">{d.name}</span>
      </div>
      <p className="text-lg font-bold text-dark-100 mt-1">{d.value}</p>
    </div>
  );
};

export default function ClaimsByStatusChart({ data = [], title = 'Claims by Status' }) {
  const total = data.reduce((sum, d) => sum + d.value, 0);

  return (
    <div className="glass p-5">
      <h3 className="text-sm font-medium text-dark-300 mb-4">{title}</h3>
      <div className="flex items-center gap-6">
        <div className="relative h-52 w-52 flex-shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={85}
                paddingAngle={3}
                dataKey="value"
                strokeWidth={0}
              >
                {data.map((entry, index) => (
                  <Cell
                    key={entry.name}
                    fill={entry.color || DEFAULT_COLORS[index % DEFAULT_COLORS.length]}
                    style={{ filter: `drop-shadow(0 0 4px ${entry.color || DEFAULT_COLORS[index % DEFAULT_COLORS.length]}40)` }}
                  />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          {/* Center total */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-2xl font-bold text-dark-100">{total}</span>
            <span className="text-[10px] text-dark-500 uppercase tracking-wider">Total</span>
          </div>
        </div>
        {/* Custom Legend */}
        <div className="flex-1 space-y-2.5 min-w-0">
          {data.map((entry, index) => (
            <div key={entry.name} className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: entry.color || DEFAULT_COLORS[index % DEFAULT_COLORS.length] }}
                />
                <span className="text-xs text-dark-400 truncate">{entry.name}</span>
              </div>
              <span className="text-xs font-semibold text-dark-200 tabular-nums flex-shrink-0">{entry.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
