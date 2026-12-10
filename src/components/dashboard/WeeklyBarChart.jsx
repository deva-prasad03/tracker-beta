import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatMinutes } from '../../utils/format.js';

const AXIS_TICK = { fontSize: 12, fill: '#94a3b8' };

export default function WeeklyBarChart({ data, dataKey = 'value', color, goal = 0, interval = 0 }) {
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" strokeOpacity={0.2} />
          <XAxis dataKey="label" interval={interval} tickLine={false} axisLine={false} tick={AXIS_TICK} />
          <YAxis tickLine={false} axisLine={false} tick={AXIS_TICK} />
          <Tooltip
            formatter={(value) => [formatMinutes(value), 'Duration']}
            cursor={{ fill: 'rgba(148,163,184,0.12)' }}
            contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 16px rgba(0,0,0,0.12)' }}
          />
          {goal > 0 && (
            <ReferenceLine
              y={goal}
              stroke="#f59e0b"
              strokeDasharray="4 4"
              label={{ value: 'Goal', position: 'insideTopRight', fill: '#f59e0b', fontSize: 11 }}
            />
          )}
          <Bar dataKey={dataKey} fill={color} radius={[6, 6, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
