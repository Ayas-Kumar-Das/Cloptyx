"use client";

import { ChartBar } from "@phosphor-icons/react/ssr";
import { LagoonBarChart } from "./LagoonCharts";
import type { ChartDatum } from "@/lib/graph/types";

export function InteractiveBarChart({
  title,
  description,
  data,
  selected,
  onSelect,
  suffix = "",
}: {
  title: string;
  description: string;
  data: ChartDatum[];
  selected?: string | null;
  onSelect?: (name: string) => void;
  suffix?: string;
}) {
  const values = data.filter((item) => item.name.trim() && Number.isFinite(item.value) && item.value >= 0).sort((a, b) => b.value - a.value).slice(0, 12);
  if (!values.length) return <section className="surface-panel p-6"><h2 className="text-base font-semibold text-[var(--text-strong)]">{title}</h2><div className="mt-5 flex items-center gap-3 bg-[var(--surface-muted)] p-4 text-sm text-[var(--text-muted)]"><ChartBar className="size-5" weight="duotone" />No records are available for this visualization.</div></section>;
  return <section data-bento-card className="visual-panel chart-panel min-w-0 overflow-hidden"><header className="chart-panel-header"><div><p className="chart-eyebrow">INTERACTIVE BREAKDOWN</p><h2>{title}</h2><p>{description}</p></div><span><ChartBar className="size-5" weight="duotone" /></span></header><div className="chart-stage"><LagoonBarChart data={values} /></div>{onSelect && <div className="chart-filter-strip">{values.slice(0, 6).map((item) => <button key={item.name} type="button" onClick={() => onSelect(item.name)} className={selected === item.name ? "is-selected" : ""} title={`${item.name}: ${item.value}${suffix}`}>{item.name}<strong>{item.value}{suffix}</strong></button>)}</div>}</section>;
}
