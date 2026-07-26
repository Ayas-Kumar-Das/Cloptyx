"use client";

import { ChartBar, ChartDonut, ChartLineUp, Pulse } from "@phosphor-icons/react/ssr";
import { useMemo } from "react";
import { LagoonBarChart, LagoonLineChart, LagoonRingChart } from "./LagoonCharts";
import { MagicBento } from "@/components/dashboard/MagicBento";
import type { ChartDatum, DashboardSectionModel } from "@/lib/graph/types";

const palette = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

function aggregate(values: string[]) {
  const counts = new Map<string, number>();
  values.filter(Boolean).forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
  return [...counts].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}

function clean(values: ChartDatum[] | undefined) {
  return (values ?? []).filter((item) => item.name && Number.isFinite(item.value) && item.value >= 0);
}

function PanelHeader({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof Pulse;
  title: string;
  description: string;
}) {
  return <header className="chart-panel-header"><div><p className="chart-eyebrow">LIVE TENANT SIGNAL</p><h2>{title}</h2><p>{description}</p></div><span><Icon className="size-5" weight="duotone" /></span></header>;
}

function TrendPanel({ data, title }: { data: ChartDatum[]; title: string }) {
  return <section data-scroll-card data-bento-card className="visual-panel chart-panel xl:col-span-7"><PanelHeader icon={ChartLineUp} title={title} description="Movement across the strongest available tenant signal." /><div className="chart-stage"><LagoonLineChart data={data} /></div></section>;
}

function DistributionPanel({
  data,
  selected,
  onSelect,
}: {
  data: ChartDatum[];
  selected: string | null;
  onSelect?: (status: string | null) => void;
}) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  return <section data-scroll-card data-bento-card className="visual-panel chart-panel xl:col-span-5"><PanelHeader icon={ChartDonut} title="State distribution" description="Select a state to focus the record table." /><div className="grid min-h-[290px] items-center gap-3 px-5 pb-5 sm:grid-cols-[minmax(180px,.9fr)_minmax(150px,1.1fr)]"><div className="h-64"><LagoonRingChart data={data} label="Records" /></div><div className="space-y-2">{data.slice(0, 5).map((item, index) => <button key={item.name} type="button" onClick={() => onSelect?.(selected === item.name ? null : item.name)} className={`chart-legend-row ${selected === item.name ? "is-selected" : ""}`}><span style={{ background: palette[index % palette.length] }} /><span title={item.name}>{item.name}</span><strong>{compact.format(item.value)}</strong></button>)}<div className="chart-total"><span>Total signal</span><strong>{compact.format(total)}</strong></div></div></div></section>;
}

function InventoryPanel({ data }: { data: ChartDatum[] }) {
  return <section data-scroll-card data-bento-card className="visual-panel chart-panel xl:col-span-12"><PanelHeader icon={ChartBar} title="Coverage profile" description="Comparative volume across the live dimensions available in this module." /><div className="chart-stage"><LagoonBarChart data={data} /></div></section>;
}

export function IntelligenceCanvas({
  model,
  selectedStatus,
  onStatusSelect,
}: {
  model: DashboardSectionModel;
  selectedStatus?: string | null;
  onStatusSelect?: (status: string | null) => void;
}) {
  const data = useMemo(() => {
    const metrics = model.metrics.flatMap((metric) => typeof metric.value === "number" && Number.isFinite(metric.value) && metric.value >= 0 ? [{ name: metric.label, value: metric.value }] : []);
    const statuses = aggregate(model.rows.map((row) => row.status)).slice(0, 5);
    const line = clean(model.charts.line?.data);
    const bar = clean(model.charts.bar?.data);
    const trend = line.length > 1 ? line : bar.length > 1 ? bar : metrics;
    const distribution = statuses.length ? statuses : clean(model.charts.donut?.data);
    return { metrics, trend, distribution, bar };
  }, [model]);

  if (!data.metrics.length && !data.trend.length && !data.distribution.length) return null;
  return <MagicBento aria-label="Live tenant intelligence" className="grid grid-flow-dense gap-4 xl:grid-cols-12">
    {data.trend.length > 1 && <TrendPanel data={data.trend} title={model.charts.line?.title ?? model.charts.bar?.title ?? "Tenant signal trend"} />}
    {data.distribution.length > 0 && <DistributionPanel data={data.distribution} selected={selectedStatus ?? null} onSelect={onStatusSelect} />}
    {!data.trend.length && !data.distribution.length && (data.bar.length > 1 || data.metrics.length > 1) && <InventoryPanel data={data.bar.length > 1 ? data.bar : data.metrics} />}
  </MagicBento>;
}
