import type { DashboardMetric } from "@/lib/graph/types";

export function MetricCard({ metric }: { metric: DashboardMetric }) {
  const validNumber = typeof metric.value !== "number" || Number.isFinite(metric.value);
  const value = metric.value === null || !validNumber ? "Unavailable" : metric.value;
  const attention = /critical|noncompliant|expired|failed|risk/i.test(metric.label) && typeof metric.value === "number" && metric.value > 0;
  return <div data-bento-card className={`metric-card group relative min-w-0 overflow-hidden border border-[var(--border)] bg-[var(--surface)] px-5 py-5 ${attention ? "is-attention" : ""}`}>
    <span className="metric-card-index" aria-hidden="true" />
    <div className="relative flex min-w-0 items-start justify-between gap-3"><p className="min-w-0 text-[12px] font-semibold leading-5 text-[var(--text-muted)]" title={metric.label}>{metric.label.toUpperCase()}</p>{attention && <span className="mt-1 size-2 shrink-0 rounded-full bg-[var(--accent)] shadow-[0_0_0_4px_rgb(123_189_232_/_0.12)]" aria-label="Requires attention" />}</div>
    <p className="metric-value relative mt-5 break-words text-[clamp(1.9rem,2.5vw,2.75rem)] font-semibold leading-[1.05] text-[var(--text-strong)]">{value}</p>
    {metric.note && <p className="relative mt-3 line-clamp-2 text-[13px] leading-5 text-[var(--text-muted)]">{metric.note}</p>}
  </div>;
}
