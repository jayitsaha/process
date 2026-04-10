import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0];
  return (
    <div className="bg-dark-800 border border-dark-600 rounded-lg px-4 py-3 shadow-xl">
      <p className="text-sm font-medium text-dark-100 mb-1">{d.payload.name}</p>
      <p className="text-xs text-dark-400">
        Active Claims: <span className="text-dark-200 font-semibold">{d.value}</span>
      </p>
    </div>
  );
};

function getBarColor(count) {
  if (count >= 15) return '#f43f5e';
  if (count >= 10) return '#f59e0b';
  return '#14b8a6';
}

export default function ProcessorWorkloadChart({ data = [], title = 'Processor Workload' }) {
  return (
    <div className="glass p-5">
      <h3 className="text-sm font-medium text-dark-300 mb-4">{title}</h3>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 5, right: 20, left: 10, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" horizontal={false} />
            <XAxis
              type="number"
              tick={{ fill: '#6b7280', fontSize: 11 }}
              axisLine={{ stroke: 'rgba(255,255,255,0.06)' }}
              tickLine={false}
            />
            <YAxis
              dataKey="name"
              type="category"
              tick={{ fill: '#9ca3af', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              width={100}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
            <Bar dataKey="claims" radius={[0, 6, 6, 0]} maxBarSize={20}>
              {data.map((entry, index) => (
                <Cell key={index} fill={getBarColor(entry.claims)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
