import type { DashboardMetric } from "@/lib/graph/types";

export function MetricCard({ metric }: { metric: DashboardMetric }) {
  const validNumber = typeof metric.value !== "number" || Number.isFinite(metric.value);
  const value = metric.value === null || !validNumber ? "Unavailable" : metric.value;
  const attention = /critical|noncompliant|expired|failed|risk/i.test(metric.label) && typeof metric.value === "number" && metric.value > 0;
  return <div className={`metric-card interactive-surface group relative min-w-0 overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] px-5 py-5 ${attention ? "border-red-300 dark:border-red-900" : ""}`}>
    <span className={`absolute inset-x-0 top-0 h-0.5 ${attention ? "bg-[var(--danger)]" : "bg-[var(--accent)] opacity-70"}`} />
    <div className="flex items-center justify-between gap-3"><p className="truncate font-mono text-[10px] font-semibold text-[var(--text-muted)]" title={metric.label}>{metric.label.toUpperCase()}</p>{attention && <span className="size-2 rounded-full bg-[var(--danger)] shadow-[0_0_0_4px_rgb(220_38_38_/_0.1)]" aria-label="Requires attention" />}</div>
    <p className={`metric-value mt-4 break-words text-3xl font-semibold ${attention ? "text-[var(--danger)]" : "text-[var(--text-strong)]"}`}>{value}</p>
    {metric.note && <p className="mt-2 line-clamp-2 text-xs leading-5 text-[var(--text-muted)]">{metric.note}</p>}
  </div>;
}
