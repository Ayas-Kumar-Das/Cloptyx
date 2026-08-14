"use client";

import { ChartBar } from "@phosphor-icons/react/ssr";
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
  const max = Math.max(...values.map((item) => item.value), 1);
  return <section data-bento-card className="visual-panel chart-panel signal-panel min-w-0 overflow-hidden"><header className="chart-panel-header"><div><h2>{title}</h2><p>{description}</p></div><span><ChartBar className="size-5" weight="duotone" /></span></header><div className="signal-ranking" aria-label={title}>{values.slice(0, 7).map((item, index) => {
    const active = selected === item.name;
    const content = <><span className="signal-rank" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span><span className="signal-copy"><span>{item.name}</span><span className="signal-track" aria-hidden="true"><span style={{ width: `${Math.max((item.value / max) * 100, item.value > 0 ? 3 : 0)}%` }} /></span></span><strong>{item.value}{suffix}</strong></>;
    return onSelect ? <button key={item.name} type="button" onClick={() => onSelect(item.name)} className={`signal-row ${active ? "is-selected" : ""}`} aria-pressed={active}>{content}</button> : <div key={item.name} className="signal-row">{content}</div>;
  })}</div></section>;
}
