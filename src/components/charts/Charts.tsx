import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCompactVND, formatNumber, formatVND } from '@/utils/format';

export const CHART_COLORS = ['#0077B6', '#00B4D8', '#FF9F43', '#90E0EF', '#032B44', '#10b981', '#e11d48', '#8b5cf6'];

type Row = Record<string, string | number>;

interface SeriesDef {
  key: string;
  name: string;
  color?: string;
}

const tooltipStyle = {
  contentStyle: { borderRadius: 14, border: '1px solid #e3e9ef', boxShadow: '0 10px 30px -12px rgb(3 43 68 / .25)', fontSize: 12 },
  labelStyle: { fontWeight: 700, color: '#032B44' },
};

export function AreaTrendChart({ data, xKey, series, money = true, height = 280 }: { data: Row[]; xKey: string; series: SeriesDef[]; money?: boolean; height?: number }) {
  return (
    <div style={{ height }} className="w-full" role="img" aria-label={`Biểu đồ ${series.map((s) => s.name).join(', ')}`}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
          <defs>
            {series.map((s, i) => (
              <linearGradient key={s.key} id={`g-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color ?? CHART_COLORS[i]} stopOpacity={0.35} />
                <stop offset="100%" stopColor={s.color ?? CHART_COLORS[i]} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e8eef3" vertical={false} />
          <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: '#5b6b7a' }} tickLine={false} axisLine={false} />
          <YAxis tick={{ fontSize: 11, fill: '#5b6b7a' }} tickLine={false} axisLine={false} width={56} tickFormatter={(v: number) => (money ? formatCompactVND(v) : formatNumber(v))} />
          <Tooltip {...tooltipStyle} formatter={(v) => (money ? formatVND(Number(v)) : formatNumber(Number(v)))} />
          {series.length > 1 && <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />}
          {series.map((s, i) => (
            <Area key={s.key} type="monotone" dataKey={s.key} name={s.name} stroke={s.color ?? CHART_COLORS[i]} strokeWidth={2.4} fill={`url(#g-${s.key})`} />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BarsChart({ data, xKey, series, money = true, height = 280, horizontal = false }: { data: Row[]; xKey: string; series: SeriesDef[]; money?: boolean; height?: number; horizontal?: boolean }) {
  return (
    <div style={{ height }} className="w-full" role="img" aria-label={`Biểu đồ cột ${series.map((s) => s.name).join(', ')}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout={horizontal ? 'vertical' : 'horizontal'} margin={{ top: 10, right: 8, left: horizontal ? 20 : 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e8eef3" vertical={horizontal} horizontal={!horizontal} />
          {horizontal ? (
            <>
              <XAxis type="number" tick={{ fontSize: 11, fill: '#5b6b7a' }} tickLine={false} axisLine={false} tickFormatter={(v: number) => (money ? formatCompactVND(v) : formatNumber(v))} />
              <YAxis type="category" dataKey={xKey} tick={{ fontSize: 11, fill: '#5b6b7a' }} tickLine={false} axisLine={false} width={130} />
            </>
          ) : (
            <>
              <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: '#5b6b7a' }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#5b6b7a' }} tickLine={false} axisLine={false} width={56} tickFormatter={(v: number) => (money ? formatCompactVND(v) : formatNumber(v))} />
            </>
          )}
          <Tooltip {...tooltipStyle} cursor={{ fill: 'rgb(144 224 239 / .15)' }} formatter={(v) => (money ? formatVND(Number(v)) : formatNumber(Number(v)))} />
          {series.length > 1 && <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />}
          {series.map((s, i) => (
            <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color ?? CHART_COLORS[i]} radius={horizontal ? [0, 6, 6, 0] : [6, 6, 0, 0]} maxBarSize={36} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function LinesChart({ data, xKey, series, height = 260, percent = false }: { data: Row[]; xKey: string; series: SeriesDef[]; height?: number; percent?: boolean }) {
  return (
    <div style={{ height }} className="w-full" role="img" aria-label="Biểu đồ đường">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e8eef3" vertical={false} />
          <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: '#5b6b7a' }} tickLine={false} axisLine={false} />
          <YAxis tick={{ fontSize: 11, fill: '#5b6b7a' }} tickLine={false} axisLine={false} width={44} tickFormatter={(v: number) => (percent ? `${v}%` : formatNumber(v))} domain={percent ? [0, 100] : ['auto', 'auto']} />
          <Tooltip {...tooltipStyle} formatter={(v) => (percent ? `${v}%` : formatNumber(Number(v)))} />
          {series.map((s, i) => (
            <Line key={s.key} type="monotone" dataKey={s.key} name={s.name} stroke={s.color ?? CHART_COLORS[i]} strokeWidth={2.5} dot={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DonutChart({ data, height = 240, money = false }: { data: { name: string; value: number }[]; height?: number; money?: boolean }) {
  return (
    <div style={{ height }} className="w-full" role="img" aria-label="Biểu đồ tròn">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="85%" paddingAngle={2} stroke="none">
            {data.map((_, i) => (
              <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip {...tooltipStyle} formatter={(v) => (money ? formatVND(Number(v)) : formatNumber(Number(v)))} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
