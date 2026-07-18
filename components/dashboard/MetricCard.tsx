import type { DashboardMetric } from "@/lib/graph/types";

export function MetricCard({ metric }: { metric: DashboardMetric }) {
  const validNumber = typeof metric.value !== "number" || Number.isFinite(metric.value);
  const value = metric.value === null || !validNumber ? "Unavailable" : metric.value;
  const attention = /critical|noncompliant|expired|failed|risk/i.test(metric.label) && typeof metric.value === "number" && metric.value > 0;
  return <div className={`interactive-surface min-w-0 rounded-lg bg-[var(--surface)] px-5 py-5 shadow-sm ${attention ? "ring-1 ring-red-200 dark:ring-red-900" : ""}`}>
    <div className="flex items-center justify-between gap-3"><p className="truncate text-xs font-semibold text-slate-500 dark:text-slate-400" title={metric.label}>{metric.label}</p>{attention && <span className="size-2 rounded-full bg-red-500" aria-label="Requires attention" />}</div>
    <p className={`mt-3 break-words text-2xl font-semibold tabular-nums ${attention ? "text-red-700 dark:text-red-300" : "text-slate-950 dark:text-white"}`}>{value}</p>
    {metric.note && <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{metric.note}</p>}
  </div>;
}
