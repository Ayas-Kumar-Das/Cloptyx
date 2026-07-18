"use client";

import { CheckCircle2, ChevronDown, CircleAlert, ExternalLink, Search, ShieldAlert } from "lucide-react";
import { useMemo, useState } from "react";
import type { ComplianceControl, ComplianceFramework } from "@/lib/graph/types";

type StatusFilter = "all" | ComplianceControl["status"];

const statusLabel = { passed: "Implemented", partial: "Partially implemented", open: "Open" } as const;
const statusStyle = {
  passed: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
  partial: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
  open: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300",
} as const;

function Summary({ framework }: { framework: ComplianceFramework }) {
  const total = framework.controls.length;
  const outcomes = [
    { label: "Implemented", value: framework.passed, color: "bg-emerald-500" },
    { label: "Partial", value: framework.partial, color: "bg-amber-500" },
    { label: "Open", value: framework.open, color: "bg-red-500" },
  ];
  return <div className="grid gap-5 lg:grid-cols-[240px_minmax(0,1fr)]">
    <section className="surface-panel grid min-h-56 place-items-center p-6 text-center"><div><div className="mx-auto grid size-32 place-items-center rounded-full border-[10px] border-blue-100 dark:border-blue-950"><div><p className="text-3xl font-semibold tabular-nums text-slate-950 dark:text-white">{framework.score === null ? "N/A" : `${framework.score}%`}</p><p className="mt-1 text-[11px] font-medium uppercase text-slate-500">Readiness</p></div></div><p className="mt-4 text-xs text-slate-500">{framework.achievedPoints.toFixed(1)} of {framework.availablePoints.toFixed(1)} mapped points</p></div></section>
    <section className="surface-panel p-5 sm:p-6"><h2 className="text-sm font-semibold text-slate-950 dark:text-white">Control outcomes</h2><p className="mt-1 text-xs text-slate-500">Live Secure Score controls mapped by Microsoft to {framework.name}</p><div className="mt-6 flex h-4 overflow-hidden rounded-sm bg-slate-100 dark:bg-slate-800" aria-label={`${framework.passed} implemented, ${framework.partial} partial, ${framework.open} open`}>{outcomes.map((item) => item.value > 0 && <span key={item.label} className={item.color} style={{ width: `${(item.value / total) * 100}%` }} />)}</div><div className="mt-6 grid gap-3 sm:grid-cols-3">{outcomes.map((item) => <div key={item.label} className="border-l-2 border-slate-200 pl-3 dark:border-slate-700"><div className="flex items-center gap-2"><span className={`size-2 rounded-sm ${item.color}`} /><span className="text-xs text-slate-500">{item.label}</span></div><p className="mt-1 text-xl font-semibold tabular-nums text-slate-950 dark:text-white">{item.value}</p></div>)}</div></section>
  </div>;
}

function ControlCard({ control }: { control: ComplianceControl }) {
  return <article className="surface-panel p-5 sm:p-6"><div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className={`rounded px-2 py-1 text-[11px] font-semibold ${statusStyle[control.status]}`}>{statusLabel[control.status]}</span><span className="text-xs text-slate-500">{control.category} · {control.service}</span></div><h3 className="mt-3 text-base font-semibold text-slate-950 dark:text-white">{control.title}</h3></div><div className="shrink-0 text-left sm:text-right"><p className="text-lg font-semibold tabular-nums text-slate-950 dark:text-white">{control.score} / {control.maxScore}</p><p className="text-[11px] text-slate-500">Secure Score points</p></div></div>
    <div className="mt-5 grid gap-5 lg:grid-cols-2"><div><p className="text-xs font-semibold uppercase text-slate-500">Tenant evidence</p><p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-300">{control.evidence}</p>{control.references.length > 0 && <div className="mt-4"><p className="text-xs font-semibold uppercase text-slate-500">Mapped requirements</p><div className="mt-2 flex flex-wrap gap-2">{control.references.map((reference) => reference.url ? <a key={`${control.id}-${reference.name}`} href={reference.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 hover:text-blue-700 dark:bg-slate-800 dark:text-slate-200">{reference.name}<ExternalLink className="size-3" /></a> : <span key={`${control.id}-${reference.name}`} className="rounded bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">{reference.name}</span>)}</div></div>}</div><div>{control.recommendation ? <><p className="text-xs font-semibold uppercase text-slate-500">Recommendation</p><p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-300">{control.recommendation}</p></> : <div className="flex items-start gap-3 text-sm text-emerald-700 dark:text-emerald-300"><CheckCircle2 className="mt-0.5 size-4 shrink-0" /><span>This mapped technical control has achieved its available Secure Score points.</span></div>}<div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">{control.implementationCost && <span>Cost: <strong className="text-slate-700 dark:text-slate-300">{control.implementationCost}</strong></span>}{control.userImpact && <span>User impact: <strong className="text-slate-700 dark:text-slate-300">{control.userImpact}</strong></span>}</div>{control.threats.length > 0 && <p className="mt-3 text-xs leading-5 text-slate-500">Threats addressed: {control.threats.join(", ")}</p>}{control.actionUrl && control.status !== "passed" && <a href={control.actionUrl} target="_blank" rel="noreferrer" className="mt-4 inline-flex h-9 items-center gap-2 rounded-md bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-700">Open remediation<ExternalLink className="size-3.5" /></a>}</div></div>
  </article>;
}

export function ComplianceWorkspace({ frameworks, sourceNote }: { frameworks: ComplianceFramework[]; sourceNote: string }) {
  const [frameworkId, setFrameworkId] = useState(frameworks[0]?.id ?? "");
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [query, setQuery] = useState("");
  const framework = frameworks.find((item) => item.id === frameworkId) ?? frameworks[0];
  const controls = useMemo(() => framework?.controls.filter((control) => {
    const matchesStatus = filter === "all" || control.status === filter;
    const text = `${control.title} ${control.category} ${control.service} ${control.references.map((item) => item.name).join(" ")}`.toLowerCase();
    return matchesStatus && text.includes(query.trim().toLowerCase());
  }) ?? [], [filter, framework, query]);

  if (!framework) return <section className="surface-panel p-6"><div className="flex items-start gap-3"><ShieldAlert className="mt-0.5 size-5 shrink-0 text-amber-600" /><div><h2 className="text-sm font-semibold text-slate-950 dark:text-white">No framework mappings returned</h2><p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">Microsoft Graph did not return compliance mappings on the connected tenant’s Secure Score control profiles. No framework score can be calculated without those mappings.</p></div></div></section>;

  return <section className="space-y-6"><div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"><div><p className="text-xs font-semibold uppercase text-blue-700 dark:text-blue-300">Framework assessment</p><h2 className="mt-1 text-xl font-semibold text-slate-950 dark:text-white">{framework.name}</h2><p className="mt-2 max-w-4xl text-xs leading-5 text-slate-500">{sourceNote}</p></div><label className="relative block min-w-64"><span className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">Compliance framework</span><select value={framework.id} onChange={(event) => { setFrameworkId(event.target.value); setFilter("all"); }} className="h-10 w-full appearance-none rounded-md border border-slate-200 bg-[var(--surface)] px-3 pr-9 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:text-white">{frameworks.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.score === null ? "N/A" : `${item.score}%`}</option>)}</select><ChevronDown className="pointer-events-none absolute bottom-3 right-3 size-4 text-slate-500" /></label></div>
    <Summary framework={framework} />
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div className="flex flex-wrap gap-2">{(["all", "open", "partial", "passed"] as StatusFilter[]).map((item) => <button key={item} onClick={() => setFilter(item)} className={`h-9 rounded-md px-3 text-xs font-semibold capitalize transition ${filter === item ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950" : "bg-[var(--surface)] text-slate-600 shadow-sm hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"}`}>{item === "passed" ? "Implemented" : item}</button>)}</div><label className="relative block sm:w-80"><Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search controls or references" className="h-9 w-full rounded-md border border-slate-200 bg-[var(--surface)] pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700" /></label></div>
    <div className="space-y-4">{controls.map((control) => <ControlCard key={control.id} control={control} />)}{controls.length === 0 && <div className="surface-panel grid min-h-36 place-items-center p-6 text-center"><div><CircleAlert className="mx-auto size-5 text-slate-400" /><p className="mt-2 text-sm text-slate-500">No mapped controls match this filter.</p></div></div>}</div>
  </section>;
}
