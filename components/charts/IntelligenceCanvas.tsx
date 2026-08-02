"use client";

import { decideComparison, decideTimeSeries } from "@/lib/presentation/chart-policy";
import { InteractiveBarChart } from "./InteractiveBarChart";
import { LagoonLineChart } from "./LagoonCharts";
import type { DashboardSectionModel } from "@/lib/graph/types";

export function IntelligenceCanvas({
  model,
  selectedStatus,
  onStatusSelect,
}: {
  model: DashboardSectionModel;
  selectedStatus?: string | null;
  onStatusSelect?: (status: string | null) => void;
}) {
  const comparison = decideComparison(model.charts.bar?.data ?? []);
  const history = decideTimeSeries(model.charts.line?.data ?? []);
  const rowStatuses = new Set(model.rows.map((row) => row.status).filter(Boolean));
  const canFilterByStatus = comparison.render && comparison.data.every((item) => rowStatuses.has(item.name));
  if (!comparison.render && !history.render) return null;
  return <div className="grid gap-5 xl:grid-cols-2">
    {comparison.render && <InteractiveBarChart title={model.charts.bar?.title ?? "Category comparison"} description={canFilterByStatus ? "Select a category to filter the records below." : "Comparison of the returned Microsoft 365 categories."} data={comparison.data} selected={canFilterByStatus ? selectedStatus : undefined} onSelect={canFilterByStatus && onStatusSelect ? (value) => onStatusSelect(selectedStatus === value ? null : value) : undefined} />}
    {history.render && <section className="visual-panel chart-panel min-w-0 overflow-hidden"><header className="chart-panel-header"><div><h2>{model.charts.line?.title ?? "History"}</h2><p>Measured Microsoft 365 values across real snapshot dates.</p></div></header><div className="chart-stage"><LagoonLineChart data={history.data} /></div></section>}
  </div>;
}
