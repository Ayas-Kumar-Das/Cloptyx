"use client";

import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BarChart3 } from "lucide-react";
import { useState } from "react";
import type { ChartDatum, DashboardSectionModel } from "@/lib/graph/types";

const colors = ["#2563eb", "#059669", "#d97706", "#dc2626", "#7c3aed", "#0891b2"];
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
  return <section className="surface-panel min-w-0 p-5 sm:p-6"><div><h2 className="text-sm font-semibold text-slate-950 dark:text-white">{title}</h2><p className="mt-1 text-xs leading-5 text-slate-500">{description}</p></div>{children}</section>;
}

function EmptyChart({ title }: { title: string }) {
  return <Frame title={title} description="No valid values are available for this visualization."><div className="grid h-56 place-items-center text-center"><div><BarChart3 className="mx-auto size-6 text-slate-300 dark:text-slate-600" /><p className="mt-3 text-sm text-slate-500">Chart data unavailable</p></div></div></Frame>;
}

function Donut({ title, data }: { title: string; data: ChartDatum[] }) {
  const values = donutData(data).filter((item) => item.value > 0);
  const [selected, setSelected] = useState<string | null>(null);
  const total = values.reduce((sum, item) => sum + item.value, 0);
  if (!values.length || total <= 0) return <EmptyChart title={title} />;
  return <Frame title={title} description={`${formatValue(total)} total across ${values.length} categories`}><div className="mt-5 grid items-center gap-5 sm:grid-cols-[minmax(0,1fr)_170px]"><div className="relative h-64 min-w-0" role="img" aria-label={`${title}. Total ${total}. ${values.map((item) => `${item.name}: ${item.value}`).join(", ")}`}><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={values} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="82%" paddingAngle={2} isAnimationActive animationDuration={450} onClick={(entry) => setSelected((current) => current === entry.name ? null : entry.name)}>{values.map((item, index) => <Cell key={`${item.name}-${item.value}`} cursor="pointer" opacity={selected && selected !== item.name ? 0.32 : 1} fill={item.color ?? colors[index % colors.length]} stroke="var(--surface)" strokeWidth={2} />)}</Pie><Tooltip formatter={(value) => formatValue(value)} contentStyle={tooltipStyle} cursor={{ fill: "transparent" }} /></PieChart></ResponsiveContainer><div className="pointer-events-none absolute inset-0 grid place-items-center"><div className="text-center"><p className="text-2xl font-semibold tabular-nums text-slate-950 dark:text-white">{formatValue(total)}</p><p className="mt-1 text-[11px] text-slate-500">{selected ?? "Total"}</p></div></div></div><ul className="space-y-1.5 text-xs" aria-label={`${title} legend`}>{values.map((item, index) => <li key={`${item.name}-legend`}><button onClick={() => setSelected((current) => current === item.name ? null : item.name)} className={`flex w-full items-center justify-between gap-3 rounded-md px-2 py-2 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800 ${selected === item.name ? "bg-blue-50 dark:bg-blue-950/40" : ""}`}><span className="flex min-w-0 items-center gap-2"><span className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: item.color ?? colors[index % colors.length] }} /><span className="truncate" title={item.name}>{item.name}</span></span><span className="font-semibold tabular-nums">{formatValue(item.value)}</span></button></li>)}</ul></div></Frame>;
}

function HorizontalBars({ title, data }: { title: string; data: ChartDatum[] }) {
  const values = clean(data).filter((item) => item.value > 0).sort((a, b) => b.value - a.value).slice(0, 10);
  if (!values.length) return <EmptyChart title={title} />;
  const height = Math.max(240, values.length * 38);
  return <Frame title={title} description="Sorted by highest reported value"><div className="mt-5 min-w-0" style={{ height }} role="img" aria-label={`${title}. ${values.map((item) => `${item.name}: ${item.value}`).join(", ")}`}><ResponsiveContainer width="100%" height="100%"><BarChart data={values} layout="vertical" margin={{ left: 4, right: 20, top: 4, bottom: 4 }}><CartesianGrid stroke="var(--border)" strokeDasharray="3 3" horizontal={false} /><XAxis type="number" allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--text-muted)" }} /><YAxis type="category" dataKey="name" width={118} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--text-muted)" }} tickFormatter={(value: string) => value.length > 18 ? `${value.slice(0, 16)}...` : value} /><Tooltip formatter={(value) => formatValue(value)} contentStyle={tooltipStyle} cursor={{ fill: "rgb(37 99 235 / 0.07)" }} /><Bar dataKey="value" fill="#2563eb" radius={[0, 4, 4, 0]} isAnimationActive animationDuration={450} /></BarChart></ResponsiveContainer></div></Frame>;
}

function TimeSeries({ title, data }: { title: string; data: ChartDatum[] }) {
  const values = clean(data);
  if (!values.length) return <EmptyChart title={title} />;
  return <Frame title={title} description={`${values.length} available snapshots; missing periods are not converted to zero`}><div className="mt-5 h-64 min-w-0" role="img" aria-label={`${title}. ${values.map((item) => `${item.name}: ${item.value}`).join(", ")}`}><ResponsiveContainer width="100%" height="100%"><LineChart data={values} margin={{ left: -10, right: 18, top: 8, bottom: 8 }}><CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--text-muted)" }} minTickGap={28} /><YAxis domain={["auto", "auto"]} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--text-muted)" }} /><Tooltip formatter={(value) => formatValue(value)} contentStyle={tooltipStyle} cursor={{ stroke: "var(--text-muted)", strokeDasharray: "3 3" }} /><Line type="linear" dataKey="value" stroke="#2563eb" strokeWidth={2.5} dot={false} activeDot={{ r: 4, strokeWidth: 2, fill: "var(--surface)" }} connectNulls={false} isAnimationActive animationDuration={450} /></LineChart></ResponsiveContainer></div></Frame>;
}

export function DashboardCharts({ charts }: { charts: DashboardSectionModel["charts"] }) {
  if (!charts.donut && !charts.bar && !charts.line) return null;
  return <div className="grid min-w-0 gap-5 xl:grid-cols-2">{charts.donut && <Donut title={charts.donut.title} data={charts.donut.data} />}{charts.bar && <HorizontalBars title={charts.bar.title} data={charts.bar.data} />}{charts.line && <TimeSeries title={charts.line.title} data={charts.line.data} />}</div>;
}
