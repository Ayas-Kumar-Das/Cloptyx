import type { DashboardMetric } from "@/lib/graph/types";

type MetricValueType = "number" | "percentage" | "technical" | "long-text" | "short-text" | "unavailable";

const wideMetricIds = new Set([
  "authentication",
  "data",
  "domain",
  "mode",
  "primaryDomain",
  "product",
  "purview",
  "tenant",
  "tenantId",
]);

function getValueType(metric: DashboardMetric): MetricValueType {
  if (metric.value === null || (typeof metric.value === "number" && !Number.isFinite(metric.value))) return "unavailable";
  if (typeof metric.value === "number") return "number";
  if (/^-?[\d,.]+(?:\.\d+)?%$/.test(metric.value.trim())) return "percentage";
  if (/(domain|url|uri|upn|principal|sku|tenant id|identifier)/i.test(`${metric.id} ${metric.label}`)) return "technical";
  if (wideMetricIds.has(metric.id) || /(tenant|organisation|organization|authentication|integration status|current mode|data source)/i.test(metric.label)) return "long-text";
  return "short-text";
}

function formatValue(metric: DashboardMetric) {
  if (metric.value === null || (typeof metric.value === "number" && !Number.isFinite(metric.value))) return "—";
  if (typeof metric.value === "number") return new Intl.NumberFormat("en-IN").format(metric.value);
  return metric.value.trim() || "—";
}

export function MetricCard({ metric }: { metric: DashboardMetric }) {
  const value = formatValue(metric);
  const valueType = getValueType(metric);
  const size = metric.note || wideMetricIds.has(metric.id) || valueType === "technical" || valueType === "long-text" ? "wide" : "compact";
  const attention = /critical|noncompliant|expired|failed|risk/i.test(metric.label) && typeof metric.value === "number" && metric.value > 0;
  return <article data-bento-card data-density={metric.note ? "detailed" : "compact"} data-size={size} data-value-type={valueType} className={`metric-card group relative min-w-0 overflow-hidden border border-[var(--border)] px-4 py-3.5 sm:px-5 ${attention ? "is-attention" : ""}`}>
    <span className="metric-card-index" aria-hidden="true" />
    <div className="relative flex min-w-0 items-start justify-between gap-3"><p className="min-w-0 text-[12px] font-semibold leading-5 text-[var(--text-muted)]">{metric.label.toUpperCase()}</p>{attention && <span className="metric-attention-dot mt-1 size-2 shrink-0 rounded-full" aria-label="Requires attention" />}</div>
    <p className="metric-value relative mt-3 font-semibold text-[var(--text-strong)]" title={String(value)}>{value}</p>
    {metric.note && <p className="relative mt-2 line-clamp-2 text-[13px] leading-5 text-[var(--text-muted)]">{metric.note}</p>}
  </article>;
}
