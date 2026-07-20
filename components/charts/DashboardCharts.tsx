"use client";

import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartBar } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import type { ChartDatum, DashboardSectionModel } from "@/lib/graph/types";

const colors = ["#087eea", "#10b8cb", "#16a36a", "#d89b14", "#dc3f59", "#7657d6"];
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

function numeric(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function formatValue(value: unknown) {
  const parsed = numeric(value);
  return parsed === null ? "Not available" : compact.format(parsed);
}

function clean(data: ChartDatum[] | null | undefined) {
  if (!Array.isArray(data)) return [];
  return data.flatMap((item) => {
    const value = numeric(item?.value);
    const name = typeof item?.name === "string" ? item.name.trim() : "";
    return name && value !== null && value >= 0 ? [{ ...item, name, value }] : [];
  });
}

function donutData(data: ChartDatum[]) {
  const sorted = clean(data).sort((a, b) => b.value - a.value);
  if (sorted.length <= 6) return sorted;
  return [...sorted.slice(0, 5), { name: "Other", value: sorted.slice(5).reduce((sum, item) => sum + item.value, 0), color: "#64748b" }];
}

const tooltipStyle = {
  backgroundColor: "var(--surface-raised)",
  border: "1px solid var(--border)",
  borderRadius: 8,
  boxShadow: "var(--shadow-md)",
  color: "var(--text)",
  fontSize: 12,
};

function Frame({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return <section className="surface-panel min-w-0 overflow-hidden"><header className="border-b border-[var(--border)] px-5 py-4 sm:px-6"><p className="font-mono text-[10px] font-semibold text-[var(--accent)]">TENANT SIGNAL</p><h2 className="mt-1 text-sm font-semibold text-[var(--text-strong)]">{title}</h2><p className="mt-1 text-xs leading-5 text-[var(--text-muted)]">{description}</p></header><div className="px-5 pb-5 sm:px-6 sm:pb-6">{children}</div></section>;
}

function EmptyChart({ title }: { title: string }) {
  return <Frame title={title} description="No valid values are available for this visualization."><div className="grid h-56 place-items-center text-center"><div><ChartBar className="mx-auto size-6 text-[var(--text-muted)]" weight="duotone" /><p className="mt-3 text-sm text-[var(--text-muted)]">Chart data unavailable</p></div></div></Frame>;
}

function Donut({ title, data }: { title: string; data: ChartDatum[] }) {
  const values = donutData(data).filter((item) => item.value > 0);
  const [selected, setSelected] = useState<string | null>(null);
  const total = values.reduce((sum, item) => sum + item.value, 0);
  if (!values.length || total <= 0) return <EmptyChart title={title} />;
  return <Frame title={title} description={`${formatValue(total)} total across ${values.length} categories`}><div className="mt-5 grid items-center gap-5 sm:grid-cols-[minmax(0,1fr)_170px]"><div className="relative h-64 min-w-0" role="img" aria-label={`${title}. Total ${total}. ${values.map((item) => `${item.name}: ${item.value}`).join(", ")}`}><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={values} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="82%" paddingAngle={2} isAnimationActive animationDuration={450} onClick={(entry) => setSelected((current) => current === entry.name ? null : entry.name)}>{values.map((item, index) => <Cell key={`${item.name}-${item.value}`} cursor="pointer" opacity={selected && selected !== item.name ? 0.32 : 1} fill={item.color ?? colors[index % colors.length]} stroke="var(--surface)" strokeWidth={2} />)}</Pie><Tooltip formatter={(value) => formatValue(value)} contentStyle={tooltipStyle} cursor={{ fill: "transparent" }} /></PieChart></ResponsiveContainer><div className="pointer-events-none absolute inset-0 grid place-items-center"><div className="text-center"><p className="metric-value text-2xl font-semibold text-[var(--text-strong)]">{formatValue(total)}</p><p className="mt-1 font-mono text-[10px] text-[var(--text-muted)]">{selected ?? "TOTAL"}</p></div></div></div><ul className="space-y-1.5 text-xs" aria-label={`${title} legend`}>{values.map((item, index) => <li key={`${item.name}-legend`}><button onClick={() => setSelected((current) => current === item.name ? null : item.name)} className={`flex w-full items-center justify-between gap-3 rounded-md px-2 py-2 text-left transition hover:bg-[var(--surface-muted)] ${selected === item.name ? "bg-[var(--accent-soft)]" : ""}`}><span className="flex min-w-0 items-center gap-2"><span className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: item.color ?? colors[index % colors.length] }} /><span className="truncate" title={item.name}>{item.name}</span></span><span className="metric-value font-semibold">{formatValue(item.value)}</span></button></li>)}</ul></div></Frame>;
}

function HorizontalBars({ title, data }: { title: string; data: ChartDatum[] }) {
  const values = clean(data).filter((item) => item.value > 0).sort((a, b) => b.value - a.value).slice(0, 10);
  if (!values.length) return <EmptyChart title={title} />;
  const height = Math.max(240, values.length * 38);
  return <Frame title={title} description="Sorted by highest reported value"><div className="mt-5 min-w-0" style={{ height }} role="img" aria-label={`${title}. ${values.map((item) => `${item.name}: ${item.value}`).join(", ")}`}><ResponsiveContainer width="100%" height="100%"><BarChart data={values} layout="vertical" margin={{ left: 4, right: 20, top: 4, bottom: 4 }}><CartesianGrid stroke="var(--border)" strokeDasharray="3 3" horizontal={false} /><XAxis type="number" allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--text-muted)" }} /><YAxis type="category" dataKey="name" width={118} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--text-muted)" }} tickFormatter={(value: string) => value.length > 18 ? `${value.slice(0, 16)}...` : value} /><Tooltip formatter={(value) => formatValue(value)} contentStyle={tooltipStyle} cursor={{ fill: "rgb(8 126 234 / 0.07)" }} /><Bar dataKey="value" fill="#087eea" radius={[0, 4, 4, 0]} isAnimationActive animationDuration={450} /></BarChart></ResponsiveContainer></div></Frame>;
}

function TimeSeries({ title, data }: { title: string; data: ChartDatum[] }) {
  const values = clean(data);
  if (!values.length) return <EmptyChart title={title} />;
  return <Frame title={title} description={`${values.length} available snapshots; missing periods are not converted to zero`}><div className="mt-5 h-64 min-w-0" role="img" aria-label={`${title}. ${values.map((item) => `${item.name}: ${item.value}`).join(", ")}`}><ResponsiveContainer width="100%" height="100%"><LineChart data={values} margin={{ left: -10, right: 18, top: 8, bottom: 8 }}><CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--text-muted)" }} minTickGap={28} /><YAxis domain={["auto", "auto"]} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--text-muted)" }} /><Tooltip formatter={(value) => formatValue(value)} contentStyle={tooltipStyle} cursor={{ stroke: "var(--text-muted)", strokeDasharray: "3 3" }} /><Line type="linear" dataKey="value" stroke="#10b8cb" strokeWidth={2.5} dot={false} activeDot={{ r: 4, strokeWidth: 2, fill: "var(--surface)" }} connectNulls={false} isAnimationActive animationDuration={450} /></LineChart></ResponsiveContainer></div></Frame>;
}

export function DashboardCharts({ charts }: { charts: DashboardSectionModel["charts"] }) {
  if (!charts.donut && !charts.bar && !charts.line) return null;
  return <div className="grid min-w-0 gap-5 xl:grid-cols-2">{charts.donut && <Donut title={charts.donut.title} data={charts.donut.data} />}{charts.bar && <HorizontalBars title={charts.bar.title} data={charts.bar.data} />}{charts.line && <TimeSeries title={charts.line.title} data={charts.line.data} />}</div>;
}
