"use client";

import { ChartDonut, ChartLineUp, GridFour, Pulse } from "@phosphor-icons/react/ssr";
import { useMemo } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ChartDatum, DashboardSectionModel } from "@/lib/graph/types";

const palette = ["#118df0", "#19c4d5", "#7657e8", "#16a36a", "#f0a429", "#e44762"];
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

function numericMetrics(model: DashboardSectionModel) {
  return model.metrics.flatMap((metric) => typeof metric.value === "number" && Number.isFinite(metric.value) && metric.value >= 0
    ? [{ name: metric.label, value: metric.value, note: metric.note }]
    : []);
}

function aggregate(values: string[]) {
  const counts = new Map<string, number>();
  values.filter(Boolean).forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
  return [...counts].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}

function clean(values: ChartDatum[] | undefined) {
  return (values ?? []).filter((item) => item.name && Number.isFinite(item.value) && item.value >= 0);
}

const tooltipStyle = {
  backgroundColor: "var(--surface-raised)",
  border: "1px solid var(--border)",
  borderRadius: 10,
  boxShadow: "var(--shadow-float)",
  color: "var(--text)",
  fontSize: 12,
};

function PanelHeader({ icon: Icon, title, description }: { icon: typeof Pulse; title: string; description: string }) {
  return <header className="flex items-start justify-between gap-4 px-5 pb-3 pt-5 sm:px-6"><div><h2 className="text-sm font-semibold text-[var(--text-strong)]">{title}</h2><p className="mt-1 text-xs leading-5 text-[var(--text-muted)]">{description}</p></div><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]"><Icon className="size-[18px]" weight="duotone" /></span></header>;
}

function MetricRadials({ data }: { data: Array<{ name: string; value: number; note?: string }> }) {
  const values = data.slice(0, 5);
  const maximum = Math.max(...values.map((item) => item.value), 1);
  const normalized = values.map((item, index) => ({ ...item, fill: palette[index % palette.length], normalized: Math.max(4, (item.value / maximum) * 100) }));
  return <section data-scroll-card className="visual-panel min-w-0 overflow-hidden xl:col-span-5"><PanelHeader icon={ChartDonut} title="Metric constellation" description="Relative profile across the live metrics returned by this module" /><div className="grid min-h-72 items-center gap-2 px-4 pb-5 sm:grid-cols-[minmax(0,1fr)_180px] sm:px-6"><div className="relative h-64"><ResponsiveContainer width="100%" height="100%"><RadialBarChart data={normalized} innerRadius="18%" outerRadius="96%" startAngle={90} endAngle={-270}><PolarAngleAxis type="number" domain={[0, 100]} tick={false} /><RadialBar dataKey="normalized" background={{ fill: "var(--surface-strong)" }} cornerRadius={8} animationDuration={900} /></RadialBarChart></ResponsiveContainer><div className="pointer-events-none absolute inset-0 grid place-items-center"><div className="grid size-24 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-center shadow-[var(--shadow-sm)]"><div><p className="metric-value text-2xl font-semibold text-[var(--text-strong)]">{values.length}</p><p className="font-mono text-[9px] text-[var(--text-muted)]">LIVE METRICS</p></div></div></div></div><ul className="space-y-2">{normalized.map((item, index) => <li key={item.name} className="flex items-center justify-between gap-3 text-xs"><span className="flex min-w-0 items-center gap-2"><span className="size-2.5 shrink-0 rounded-sm" style={{ background: palette[index % palette.length] }} /><span className="truncate text-[var(--text-muted)]" title={item.name}>{item.name}</span></span><span className="metric-value font-semibold text-[var(--text-strong)]">{compact.format(item.value)}</span></li>)}</ul></div></section>;
}

function SignalArea({ data, title }: { data: ChartDatum[]; title: string }) {
  return <section data-scroll-card className="visual-panel min-w-0 overflow-hidden xl:col-span-7"><PanelHeader icon={ChartLineUp} title={title} description="Live values across the strongest available tenant signal" /><div className="h-72 px-2 pb-4 pr-4 sm:px-4"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data} margin={{ left: -18, right: 12, top: 12, bottom: 2 }}><defs><linearGradient id="cloptyxArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#19c4d5" stopOpacity={0.42} /><stop offset="100%" stopColor="#118df0" stopOpacity={0.02} /></linearGradient></defs><CartesianGrid stroke="var(--border)" strokeDasharray="3 5" vertical={false} /><XAxis dataKey="name" axisLine={false} tickLine={false} minTickGap={28} tick={{ fontSize: 10, fill: "var(--text-muted)" }} /><YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "var(--text-muted)" }} /><Tooltip formatter={(value) => compact.format(Number(value))} contentStyle={tooltipStyle} cursor={{ stroke: "var(--cyan)", strokeDasharray: "4 4" }} /><Area type="monotone" dataKey="value" stroke="#19c4d5" strokeWidth={3} fill="url(#cloptyxArea)" activeDot={{ r: 5, fill: "#118df0", stroke: "var(--surface-raised)", strokeWidth: 3 }} animationDuration={1000} /></AreaChart></ResponsiveContainer></div></section>;
}

function StatusDistribution({ data, selected, onSelect }: { data: ChartDatum[]; selected: string | null; onSelect?: (status: string | null) => void }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  return <section data-scroll-card className="visual-panel min-w-0 overflow-hidden xl:col-span-4"><PanelHeader icon={ChartDonut} title="State distribution" description="Select a segment to filter the record table" /><div className="relative h-56"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius="57%" outerRadius="82%" paddingAngle={3} onClick={(entry) => onSelect?.(selected === entry.name ? null : entry.name)}>{data.map((item, index) => <Cell key={item.name} fill={palette[index % palette.length]} opacity={selected && selected !== item.name ? 0.25 : 1} cursor={onSelect ? "pointer" : "default"} stroke="var(--surface)" strokeWidth={3} />)}</Pie><Tooltip formatter={(value) => compact.format(Number(value))} contentStyle={tooltipStyle} /></PieChart></ResponsiveContainer><div className="pointer-events-none absolute inset-0 grid place-items-center"><div className="text-center"><p className="metric-value text-3xl font-semibold text-[var(--text-strong)]">{compact.format(total)}</p><p className="font-mono text-[9px] text-[var(--text-muted)]">RECORDS</p></div></div></div><div className="grid grid-cols-2 gap-x-4 gap-y-2 px-5 pb-5">{data.slice(0, 6).map((item, index) => <button type="button" key={item.name} onClick={() => onSelect?.(selected === item.name ? null : item.name)} className="flex min-w-0 items-center gap-2 text-left text-[11px] text-[var(--text-muted)]"><span className="size-2 shrink-0 rounded-sm" style={{ background: palette[index % palette.length] }} /><span className="truncate">{item.name}</span></button>)}</div></section>;
}

function CoverageMatrix({ categories, statuses, rows, onSelect }: { categories: ChartDatum[]; statuses: ChartDatum[]; rows: DashboardSectionModel["rows"]; onSelect?: (status: string | null) => void }) {
  const visibleCategories = categories.slice(0, 5);
  const visibleStatuses = statuses.slice(0, 5);
  const maximum = Math.max(1, ...visibleCategories.flatMap((category) => visibleStatuses.map((status) => rows.filter((row) => (row.category ?? "Uncategorized") === category.name && row.status === status.name).length)));
  return <section data-scroll-card className="visual-panel min-w-0 overflow-hidden xl:col-span-8"><PanelHeader icon={GridFour} title="Coverage matrix" description="Record concentration by category and state" /><div className="app-scrollbar overflow-x-auto px-5 pb-6 sm:px-6"><div className="min-w-[560px]"><div className="grid gap-2" style={{ gridTemplateColumns: `minmax(130px, 1.2fr) repeat(${visibleStatuses.length}, minmax(72px, 1fr))` }}><span />{visibleStatuses.map((status) => <button type="button" key={status.name} onClick={() => onSelect?.(status.name)} className="truncate px-1 text-center font-mono text-[9px] text-[var(--text-muted)]" title={status.name}>{status.name.toUpperCase()}</button>)}{visibleCategories.map((category) => <div className="contents" key={category.name}><span className="truncate py-3 text-xs font-medium text-[var(--text)]" title={category.name}>{category.name}</span>{visibleStatuses.map((status) => { const count = rows.filter((row) => (row.category ?? "Uncategorized") === category.name && row.status === status.name).length; const strength = count / maximum; return <button type="button" key={`${category.name}-${status.name}`} onClick={() => onSelect?.(status.name)} aria-label={`${category.name}, ${status.name}: ${count}`} className="group relative min-h-11 overflow-hidden rounded-md border border-[var(--border)] bg-[var(--surface-muted)]"><span className="absolute inset-x-0 bottom-0 bg-[var(--accent)] transition-all duration-500 group-hover:bg-[var(--cyan)]" style={{ height: `${Math.max(count ? 14 : 0, strength * 100)}%`, opacity: 0.18 + strength * 0.62 }} /><span className="metric-value relative text-xs font-semibold text-[var(--text-strong)]">{count}</span></button>; })}</div>)}</div></div></div></section>;
}

export function IntelligenceCanvas({ model, selectedStatus, onStatusSelect }: { model: DashboardSectionModel; selectedStatus?: string | null; onStatusSelect?: (status: string | null) => void }) {
  const data = useMemo(() => {
    const metrics = numericMetrics(model);
    const statuses = aggregate(model.rows.map((row) => row.status)).slice(0, 6);
    const categories = aggregate(model.rows.map((row) => row.category ?? "Uncategorized")).slice(0, 6);
    const line = clean(model.charts.line?.data);
    const bar = clean(model.charts.bar?.data);
    const trend = line.length > 1 ? line : bar.length > 1 ? bar : metrics.map(({ name, value }) => ({ name, value }));
    const distribution = statuses.length ? statuses : clean(model.charts.donut?.data);
    return { metrics, statuses, categories, trend, distribution };
  }, [model]);

  if (!data.metrics.length && !data.trend.length && !data.distribution.length) return null;
  return <section aria-label="Live tenant intelligence" className="grid grid-flow-dense gap-4 xl:grid-cols-12">
    {data.trend.length > 1 && <SignalArea data={data.trend} title={model.charts.line?.title ?? model.charts.bar?.title ?? "Live metric profile"} />}
    {data.metrics.length > 1 && <MetricRadials data={data.metrics} />}
    {data.distribution.length > 0 && <StatusDistribution data={data.distribution} selected={selectedStatus ?? null} onSelect={onStatusSelect} />}
    {model.rows.length > 0 && data.categories.length > 0 && data.statuses.length > 0 && <CoverageMatrix categories={data.categories} statuses={data.statuses} rows={model.rows} onSelect={onStatusSelect} />}
  </section>;
}
