"use client";

import { ChartBar, ChartDonut, ChartLineUp } from "@phosphor-icons/react/ssr";
import { LagoonBarChart, LagoonLineChart, LagoonRingChart } from "./LagoonCharts";
import type { DashboardSectionModel } from "@/lib/graph/types";

export function DashboardCharts({ charts }: { charts: DashboardSectionModel["charts"] }) {
  const entries = [
    charts.line ? { key: "line", chart: charts.line } : null,
    charts.bar ? { key: "bar", chart: charts.bar } : null,
    charts.donut ? { key: "donut", chart: charts.donut } : null,
  ].filter(Boolean) as Array<{ key: "line" | "bar" | "donut"; chart: NonNullable<DashboardSectionModel["charts"]["line"]> }>;

  if (!entries.length) return null;
  return <div className="grid gap-4 xl:grid-cols-2">{entries.map(({ key, chart }) => {
    const Icon = key === "line" ? ChartLineUp : key === "bar" ? ChartBar : ChartDonut;
    return <section key={key} data-bento-card className="visual-panel chart-panel min-w-0 overflow-hidden"><header className="chart-panel-header"><div><p className="chart-eyebrow">BKLIT LAGOON SERIES</p><h2>{chart.title}</h2><p>Live Microsoft Graph visualization.</p></div><span><Icon className="size-5" weight="duotone" /></span></header><div className="chart-stage">{key === "line" ? <LagoonLineChart data={chart.data} /> : key === "bar" ? <LagoonBarChart data={chart.data} /> : <LagoonRingChart data={chart.data} />}</div></section>;
  })}</div>;
}
