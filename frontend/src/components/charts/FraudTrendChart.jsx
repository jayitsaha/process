import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';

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

export default function FraudTrendChart({ data = [], title = 'Fraud Detection Trend' }) {
  return (
    <div className="glass p-5">
      <h3 className="text-sm font-medium text-dark-300 mb-4">{title}</h3>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="fraudGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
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
            <ReferenceLine
              y={60}
              stroke="#f59e0b"
              strokeDasharray="6 4"
              strokeOpacity={0.5}
              label={{
                value: 'High-Risk Threshold',
                fill: '#f59e0b',
                fontSize: 10,
                position: 'insideTopRight',
              }}
            />
            <Line
              type="monotone"
              dataKey="flagged"
              name="Flagged"
              stroke="#f43f5e"
              strokeWidth={2.5}
              dot={{ r: 3, fill: '#f43f5e', stroke: '#0d1117', strokeWidth: 2 }}
              activeDot={{ r: 5, fill: '#f43f5e', stroke: '#0d1117', strokeWidth: 2 }}
            />
            <Line
              type="monotone"
              dataKey="cleared"
              name="Cleared"
              stroke="#10b981"
              strokeWidth={2}
              dot={{ r: 3, fill: '#10b981', stroke: '#0d1117', strokeWidth: 2 }}
              activeDot={{ r: 5, fill: '#10b981', stroke: '#0d1117', strokeWidth: 2 }}
              strokeDasharray="5 5"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
