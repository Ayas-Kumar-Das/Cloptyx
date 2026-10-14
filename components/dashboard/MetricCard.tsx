import Link from "next/link";
import type { DashboardMetric } from "@/lib/graph/types";
import {
  Buildings,
  Devices,
  GlobeHemisphereWest,
  Key,
  ShieldCheck,
  Stack,
  UserCirclePlus,
  UsersThree,
} from "@phosphor-icons/react/ssr";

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

function MetricIcon({ metric }: { metric: DashboardMetric }) {
  const descriptor = `${metric.id} ${metric.label}`.toLowerCase();
  const props = { className: "size-[18px]", weight: "duotone" as const };
  if (/tenant|organisation|organization/.test(descriptor)) return <Buildings {...props} />;
  if (/domain|url|uri/.test(descriptor)) return <GlobeHemisphereWest {...props} />;
  if (/guest/.test(descriptor)) return <UserCirclePlus {...props} />;
  if (/user|member|group/.test(descriptor)) return <UsersThree {...props} />;
  if (/device|intune|endpoint/.test(descriptor)) return <Devices {...props} />;
  if (/score|secure|compliance|risk/.test(descriptor)) return <ShieldCheck {...props} />;
  if (/license|licence|sku|application|app/.test(descriptor)) return <Stack {...props} />;
  return <Key {...props} />;
}

export function MetricCard({ metric, href }: { metric: DashboardMetric; href?: string }) {
  const value = formatValue(metric);
  const valueType = getValueType(metric);
  const size = metric.note || wideMetricIds.has(metric.id) || valueType === "technical" || valueType === "long-text" ? "wide" : "compact";
  const attention = /critical|noncompliant|expired|failed|risk/i.test(metric.label) && typeof metric.value === "number" && metric.value > 0;
  const content = <article data-bento-card data-density={metric.note ? "detailed" : "compact"} data-size={size} data-value-type={valueType} className={`metric-card group relative min-w-0 overflow-hidden ${attention ? "is-attention" : ""}`}>
    <div className="metric-icon" aria-hidden="true"><MetricIcon metric={metric} /></div>
    <div className="min-w-0 flex-1">
      <div className="flex min-w-0 items-start justify-between gap-3"><p className="min-w-0 text-[11px] font-bold leading-4 text-[var(--text-muted)]">{metric.label.toUpperCase()}</p>{attention && <span className="metric-attention-dot mt-1 size-2 shrink-0 rounded-full" aria-label="Requires attention" />}</div>
      <p className="metric-value mt-1.5 font-semibold text-[var(--text-strong)]" title={String(value)}>{value}</p>
      {metric.note && <p className="mt-1 line-clamp-2 text-[12px] leading-4 text-[var(--text-muted)]">{metric.note}</p>}
    </div>
  </article>;
  return href ? <Link href={href} aria-label={`Open ${metric.label} details`} className="block min-w-0 rounded-[var(--radius-panel)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] [&>article]:h-full">{content}</Link> : content;
}
