// Sales overview chart (placeholder data until Phase 9).
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import Card from './Card.jsx';

const SERIES_COLOR = '#257de0';

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
      <p className="font-medium text-slate-900">{label}</p>
      <p className="text-slate-600">Sales: {payload[0].value.toLocaleString()}</p>
    </div>
  );
}

export default function SalesChart({ data = [] }) {
  const hasData = data.some((d) => d.sales > 0);

  return (
    <Card
      title="Sales Overview"
      action={<span className="text-xs text-slate-400">Last 6 months · placeholder</span>}
    >
      <div className="relative h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="#eef0f3" />
            <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: '#666666', fontSize: 12 }} />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fill: '#666666', fontSize: 12 }}
              domain={[0, hasData ? 'auto' : 100]}
            />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(15,23,42,0.04)' }} />
            <Bar dataKey="sales" fill={SERIES_COLOR} radius={[4, 4, 0, 0]} maxBarSize={36} />
          </BarChart>
        </ResponsiveContainer>

        {!hasData && (
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="rounded-lg bg-white/90 px-4 py-2 text-center text-sm text-slate-500 shadow-sm ring-1 ring-slate-200">
              No sales data yet — it will appear after Google Drive files are analysed.
            </p>
          </div>
        )}
      </div>
    </Card>
  );
}
