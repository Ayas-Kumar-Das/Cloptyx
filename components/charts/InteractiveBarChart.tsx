"use client";

import { BarChart3 } from "lucide-react";
import type { ChartDatum } from "@/lib/graph/types";

export function InteractiveBarChart({ title, description, data, selected, onSelect, suffix = "" }: { title: string; description: string; data: ChartDatum[]; selected?: string | null; onSelect?: (name: string) => void; suffix?: string }) {
  const values = data.filter((item) => item.name.trim() && Number.isFinite(item.value) && item.value >= 0).sort((a, b) => b.value - a.value).slice(0, 12);
  const maximum = values.length ? Math.max(...values.map((item) => item.value)) : 0;
  if (!values.length || maximum <= 0) return <section className="surface-panel p-5"><h2 className="text-sm font-semibold">{title}</h2><div className="mt-5 flex items-center gap-3 rounded-md bg-slate-50 p-4 text-sm text-slate-500 dark:bg-slate-900"><BarChart3 className="size-5" />No records are available for this visualization.</div></section>;
  return <section className="surface-panel min-w-0 p-5 sm:p-6"><h2 className="text-sm font-semibold">{title}</h2><p className="mt-1 text-xs text-slate-500">{description}</p><div className="mt-6 space-y-3" role="list" aria-label={title}>{values.map((item) => <button key={item.name} type="button" onClick={() => onSelect?.(item.name)} disabled={!onSelect} title={`${item.name}: ${item.value}${suffix}`} className={`grid w-full grid-cols-[minmax(90px,0.42fr)_minmax(100px,1fr)_54px] items-center gap-3 rounded-md p-1.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${onSelect ? "hover:bg-blue-50 dark:hover:bg-blue-950/30" : "cursor-default"} ${selected === item.name ? "bg-blue-50 dark:bg-blue-950/40" : ""}`}><span className="truncate text-xs font-medium" title={item.name}>{item.name}</span><span className="h-3 overflow-hidden rounded-sm bg-slate-100 dark:bg-slate-800"><span className="block h-full rounded-sm bg-blue-600" style={{ width: `${Math.max(3, (item.value / maximum) * 100)}%` }} /></span><span className="text-right text-xs font-semibold tabular-nums">{item.value}{suffix}</span></button>)}</div></section>;
}
