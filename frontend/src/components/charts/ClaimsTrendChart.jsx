import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-dark-800 border border-dark-600 rounded-lg px-4 py-3 shadow-xl">
      <p className="text-xs text-dark-400 mb-2">{label}</p>
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center gap-2 text-sm">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
          <span className="text-dark-300">{entry.name}:</span>
          <span className="font-semibold text-dark-100">{entry.value}</span>
        </div>
      ))}
    </div>
  );
};

export default function ClaimsTrendChart({ data = [], title = 'Claims Volume (30 Days)' }) {
  return (
    <div className="glass p-5">
      <h3 className="text-sm font-medium text-dark-300 mb-4">{title}</h3>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="gradPreAuth" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#14b8a6" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#14b8a6" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gradFinalClaim" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
            <XAxis
              dataKey="date"
              tick={{ fill: '#6b7280', fontSize: 11 }}
              axisLine={{ stroke: 'rgba(255,255,255,0.06)' }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: '#6b7280', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend
              iconType="circle"
              iconSize={8}
              wrapperStyle={{ fontSize: 12, color: '#9ca3af', paddingTop: 8 }}
            />
            <Area
              type="monotone"
              dataKey="preAuth"
              name="Pre-Auth"
              stroke="#14b8a6"
              strokeWidth={2}
              fill="url(#gradPreAuth)"
              dot={false}
              activeDot={{ r: 4, fill: '#14b8a6', stroke: '#0d1117', strokeWidth: 2 }}
            />
            <Area
              type="monotone"
              dataKey="finalClaim"
              name="Final Claim"
              stroke="#8b5cf6"
              strokeWidth={2}
              fill="url(#gradFinalClaim)"
              dot={false}
              activeDot={{ r: 4, fill: '#8b5cf6', stroke: '#0d1117', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
