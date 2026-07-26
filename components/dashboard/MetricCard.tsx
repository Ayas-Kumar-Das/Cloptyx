import type { DashboardMetric } from "@/lib/graph/types";

export function MetricCard({ metric }: { metric: DashboardMetric }) {
  const validNumber = typeof metric.value !== "number" || Number.isFinite(metric.value);
  const value = metric.value === null || !validNumber ? "Unavailable" : metric.value;
  const attention = /critical|noncompliant|expired|failed|risk/i.test(metric.label) && typeof metric.value === "number" && metric.value > 0;
  return <div data-bento-card data-density={metric.note ? "detailed" : "compact"} className={`metric-card group relative min-w-0 overflow-hidden border border-[var(--border)] px-4 py-3.5 sm:px-5 ${attention ? "is-attention" : ""}`}>
    <span className="metric-card-index" aria-hidden="true" />
    <div className="relative flex min-w-0 items-start justify-between gap-3"><p className="min-w-0 text-[12px] font-semibold leading-5 text-[var(--text-muted)]" title={metric.label}>{metric.label.toUpperCase()}</p>{attention && <span className="metric-attention-dot mt-1 size-2 shrink-0 rounded-full" aria-label="Requires attention" />}</div>
    <p className="metric-value relative mt-3 break-words text-[clamp(1.7rem,2.2vw,2.35rem)] font-semibold leading-[1.08] text-[var(--text-strong)]">{value}</p>
    {metric.note && <p className="relative mt-2 line-clamp-2 text-[13px] leading-5 text-[var(--text-muted)]">{metric.note}</p>}
  </div>;
}
