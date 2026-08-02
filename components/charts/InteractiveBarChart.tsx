"use client";

import { ChartBar } from "@phosphor-icons/react/ssr";
import { LagoonBarChart } from "./LagoonCharts";
import { decideComparison } from "@/lib/presentation/chart-policy";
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
  const decision = decideComparison([...data].sort((a, b) => b.value - a.value));
  if (!decision.render) return null;
  const values = decision.data;
  return <section data-bento-card className="visual-panel chart-panel min-w-0 overflow-hidden"><header className="chart-panel-header"><div><h2>{title}</h2><p>{description}</p></div><span><ChartBar className="size-5" weight="duotone" /></span></header><div className="chart-stage"><LagoonBarChart data={values} /></div>{onSelect && <div className="chart-filter-strip">{values.slice(0, 6).map((item) => <button key={item.name} type="button" onClick={() => onSelect(item.name)} className={selected === item.name ? "is-selected" : ""} aria-pressed={selected === item.name}>{item.name}<strong>{item.value}{suffix}</strong></button>)}</div>}</section>;
}
