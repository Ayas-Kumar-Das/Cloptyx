"use client";

import { ChartBar, ChartLineUp } from "@phosphor-icons/react/ssr";
import { LagoonBarChart, LagoonLineChart } from "./LagoonCharts";
import { decideComparison, decideTimeSeries } from "@/lib/presentation/chart-policy";
import type { DashboardSectionModel } from "@/lib/graph/types";

export function DashboardCharts({ charts }: { charts: DashboardSectionModel["charts"] }) {
  const line = charts.line ? decideTimeSeries(charts.line.data) : null;
  const bar = charts.bar ? decideComparison(charts.bar.data) : null;
  const entries = [
    charts.line && line?.render ? { key: "line" as const, chart: { ...charts.line, data: line.data } } : null,
    charts.bar && bar?.render ? { key: "bar" as const, chart: { ...charts.bar, data: bar.data } } : null,
  ].filter(Boolean) as Array<{ key: "line" | "bar"; chart: NonNullable<DashboardSectionModel["charts"]["line"]> }>;

  if (!entries.length) return null;
  return <div className="grid gap-4 xl:grid-cols-2">{entries.map(({ key, chart }) => {
    const Icon = key === "line" ? ChartLineUp : ChartBar;
    return <section key={key} data-bento-card className="visual-panel chart-panel min-w-0 overflow-hidden"><header className="chart-panel-header"><div><h2>{chart.title}</h2><p>{key === "line" ? "Measured values across real snapshot dates." : "Comparison of the returned Microsoft 365 categories."}</p></div><span><Icon className="size-5" weight="duotone" /></span></header><div className="chart-stage">{key === "line" ? <LagoonLineChart data={chart.data} /> : <LagoonBarChart data={chart.data} />}</div></section>;
  })}</div>;
}
