"use client";

import {
  Activity,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  ClipboardCheck,
  Database,
  ExternalLink,
  FileCheck2,
  LayoutDashboard,
  ListChecks,
  Search,
  ShieldCheck,
} from "lucide-react";
import { useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ComplianceControl, ComplianceFramework, DashboardSectionModel } from "@/lib/graph/types";

type ComplianceData = NonNullable<DashboardSectionModel["compliance"]>;
type ViewId = "overview" | "regulations" | "actions" | "evidence" | "coverage" | "purview";
type StatusFilter = "all" | ComplianceControl["status"];

const views: Array<{ id: ViewId; label: string; icon: typeof LayoutDashboard }> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "regulations", label: "Regulations", icon: FileCheck2 },
  { id: "actions", label: "Improvement actions", icon: ListChecks },
  { id: "evidence", label: "Evidence & testing", icon: Database },
  { id: "coverage", label: "Coverage", icon: BarChart3 },
  { id: "purview", label: "Purview tools", icon: ShieldCheck },
];

const statusLabel = { passed: "Implemented", partial: "Partial", open: "Open" } as const;
const statusStyle = {
  passed: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
  partial: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
  open: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300",
} as const;

const tooltipStyle = { backgroundColor: "var(--surface-raised)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--text)", fontSize: 12 };

function ScoreRing({ score, label }: { score: number | null; label: string }) {
  const value = score ?? 0;
  return <div className="grid place-items-center"><div className="grid size-32 place-items-center rounded-full" style={{ background: `conic-gradient(#2563eb ${value * 3.6}deg, var(--border) 0deg)` }}><div className="grid size-[104px] place-items-center rounded-full bg-[var(--surface)] text-center"><div><p className="text-3xl font-semibold tabular-nums text-slate-950 dark:text-white">{score === null ? "N/A" : `${score}%`}</p><p className="mt-1 text-[10px] font-semibold uppercase text-slate-500">{label}</p></div></div></div></div>;
}

function OutcomeBar({ passed, partial, open }: { passed: number; partial: number; open: number }) {
  const total = passed + partial + open;
  const items = [
    { label: "Implemented", value: passed, color: "bg-emerald-500" },
    { label: "Partial", value: partial, color: "bg-amber-500" },
    { label: "Open", value: open, color: "bg-red-500" },
  ];
  return <div><div className="flex h-3 overflow-hidden rounded-sm bg-slate-100 dark:bg-slate-800">{items.map((item) => total > 0 && item.value > 0 ? <span key={item.label} className={item.color} style={{ width: `${(item.value / total) * 100}%` }} /> : null)}</div><div className="mt-4 grid grid-cols-3 gap-3">{items.map((item) => <div key={item.label}><div className="flex items-center gap-2"><span className={`size-2 rounded-sm ${item.color}`} /><span className="text-[11px] text-slate-500">{item.label}</span></div><p className="mt-1 text-lg font-semibold tabular-nums">{item.value}</p></div>)}</div></div>;
}

function FrameworkSummary({ framework }: { framework: ComplianceFramework }) {
  return <div className="grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)]"><section className="surface-panel grid min-h-52 place-items-center p-5"><div><ScoreRing score={framework.score} label="Readiness" /><p className="mt-4 text-center text-xs text-slate-500">{framework.achievedPoints.toFixed(1)} / {framework.availablePoints.toFixed(1)} mapped points</p></div></section><section className="surface-panel p-5 sm:p-6"><h3 className="text-sm font-semibold">Control outcomes</h3><p className="mt-1 text-xs text-slate-500">{framework.controls.length} Microsoft-mapped technical controls</p><div className="mt-7"><OutcomeBar passed={framework.passed} partial={framework.partial} open={framework.open} /></div></section></div>;
}

function ControlCard({ control, compact = false }: { control: ComplianceControl; compact?: boolean }) {
  return <article className="surface-panel p-5"><div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className={`rounded px-2 py-1 text-[11px] font-semibold ${statusStyle[control.status]}`}>{statusLabel[control.status]}</span><span className="text-xs text-slate-500">{control.category} · {control.service}</span></div><h3 className="mt-3 text-sm font-semibold text-slate-950 dark:text-white">{control.title}</h3></div><div className="shrink-0"><p className="text-base font-semibold tabular-nums">{control.score} / {control.maxScore}</p><p className="text-[10px] text-slate-500">Secure Score points</p></div></div>{!compact && <div className="mt-5 grid gap-5 lg:grid-cols-2"><div><p className="text-[11px] font-semibold uppercase text-slate-500">Tenant evidence</p><p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-300">{control.evidence}</p>{control.references.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{control.references.map((reference) => reference.url ? <a key={`${control.id}-${reference.name}`} href={reference.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-1 text-xs font-medium dark:bg-slate-800">{reference.name}<ExternalLink className="size-3" /></a> : <span key={`${control.id}-${reference.name}`} className="rounded bg-slate-100 px-2 py-1 text-xs font-medium dark:bg-slate-800">{reference.name}</span>)}</div>}</div><div>{control.recommendation ? <><p className="text-[11px] font-semibold uppercase text-slate-500">Recommendation</p><p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-300">{control.recommendation}</p></> : <div className="flex gap-2 text-sm text-emerald-700 dark:text-emerald-300"><CheckCircle2 className="mt-0.5 size-4 shrink-0" />Available points achieved</div>}<div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">{control.implementationCost && <span>Cost: <strong>{control.implementationCost}</strong></span>}{control.userImpact && <span>User impact: <strong>{control.userImpact}</strong></span>}</div>{control.threats.length > 0 && <p className="mt-3 text-xs leading-5 text-slate-500">Threats: {control.threats.join(", ")}</p>}{control.actionUrl && control.status !== "passed" && <a href={control.actionUrl} target="_blank" rel="noreferrer" className="mt-4 inline-flex h-9 items-center gap-2 rounded-md bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-700">Open remediation<ExternalLink className="size-3.5" /></a>}</div></div>}</article>;
}

function OverviewView({ data }: { data: ComplianceData }) {
  const allControls = data.technicalControls;
  const passed = allControls.filter((item) => item.status === "passed").length;
  const partial = allControls.filter((item) => item.status === "partial").length;
  const open = allControls.filter((item) => item.status === "open").length;
  const currentScore = data.scoreHistory.at(-1)?.value ?? null;
  const priorities = allControls.filter((item) => item.status !== "passed").slice(0, 5);
  return <div className="space-y-6"><div className="grid gap-5 xl:grid-cols-[240px_minmax(0,1fr)]"><section className="surface-panel grid min-h-60 place-items-center p-6"><ScoreRing score={currentScore} label="Secure Score" /></section><section className="surface-panel p-5 sm:p-6"><div className="flex items-start justify-between gap-4"><div><h2 className="text-sm font-semibold">Technical control posture</h2><p className="mt-1 text-xs text-slate-500">Live control results available through Microsoft Secure Score</p></div><span className="text-xs font-medium text-slate-500">{allControls.length} controls</span></div><div className="mt-8"><OutcomeBar passed={passed} partial={partial} open={open} /></div><div className="mt-6 grid gap-3 border-t border-slate-200 pt-5 sm:grid-cols-3 dark:border-slate-800"><div><p className="text-xs text-slate-500">Mapped regulations</p><p className="mt-1 text-xl font-semibold">{data.frameworks.length}</p></div><div><p className="text-xs text-slate-500">Mapped controls</p><p className="mt-1 text-xl font-semibold">{data.mappedControls}</p></div><div><p className="text-xs text-slate-500">Evidence sources</p><p className="mt-1 text-xl font-semibold">{data.evidenceSources.filter((item) => item.state === "ready").length} / {data.evidenceSources.length}</p></div></div></section></div><div className="grid gap-5 xl:grid-cols-2"><section className="surface-panel p-5 sm:p-6"><h2 className="text-sm font-semibold">Framework comparison</h2><p className="mt-1 text-xs text-slate-500">Cloptyx readiness across Microsoft-mapped technical controls</p><div className="mt-6 space-y-4">{data.frameworks.slice(0, 8).map((framework) => <div key={framework.id}><div className="mb-1.5 flex justify-between gap-4 text-xs"><span className="truncate font-medium">{framework.name}</span><span className="tabular-nums text-slate-500">{framework.score === null ? "N/A" : `${framework.score}%`}</span></div><div className="h-2 overflow-hidden rounded-sm bg-slate-100 dark:bg-slate-800"><div className="h-full bg-blue-600" style={{ width: `${framework.score ?? 0}%` }} /></div></div>)}{data.frameworks.length === 0 && <p className="text-sm text-slate-500">Microsoft Graph returned no certification mappings for this tenant.</p>}</div></section><section className="surface-panel p-5 sm:p-6"><h2 className="text-sm font-semibold">Score trend</h2><p className="mt-1 text-xs text-slate-500">Historical Microsoft Secure Score percentage</p><div className="mt-5 h-64">{data.scoreHistory.length ? <ResponsiveContainer width="100%" height="100%"><LineChart data={data.scoreHistory}><CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 10, fill: "var(--text-muted)" }} axisLine={false} tickLine={false} /><YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "var(--text-muted)" }} axisLine={false} tickLine={false} /><Tooltip contentStyle={tooltipStyle} /><Line dataKey="value" stroke="#2563eb" strokeWidth={2.5} dot={false} /></LineChart></ResponsiveContainer> : <div className="grid h-full place-items-center text-sm text-slate-500">Score history unavailable</div>}</div></section></div><section><div className="mb-4"><h2 className="text-sm font-semibold">Highest-impact improvements</h2><p className="mt-1 text-xs text-slate-500">Ordered by remaining available Secure Score points</p></div><div className="grid gap-4 xl:grid-cols-2">{priorities.map((control) => <ControlCard key={control.id} control={control} compact />)}</div></section></div>;
}

function RegulationsView({ data }: { data: ComplianceData }) {
  const [frameworkId, setFrameworkId] = useState(data.frameworks[0]?.id ?? "");
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [query, setQuery] = useState("");
  const framework = data.frameworks.find((item) => item.id === frameworkId) ?? data.frameworks[0];
  const controls = framework?.controls.filter((control) => (filter === "all" || control.status === filter) && `${control.title} ${control.references.map((item) => item.name).join(" ")}`.toLowerCase().includes(query.toLowerCase())) ?? [];
  if (!framework) return <EmptyPanel title="No regulation mappings returned" message="Microsoft Graph did not return certification mappings for this tenant. Technical controls and improvement actions remain available in the other views." />;
  return <div className="space-y-6"><div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"><div><p className="text-xs font-semibold uppercase text-blue-700 dark:text-blue-300">Regulation assessment</p><h2 className="mt-1 text-xl font-semibold">{framework.name}</h2><p className="mt-2 max-w-3xl text-xs leading-5 text-slate-500">{data.sourceNote}</p></div><label className="relative block min-w-72"><span className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">Regulation or certification</span><select value={framework.id} onChange={(event) => { setFrameworkId(event.target.value); setFilter("all"); }} className="h-10 w-full appearance-none rounded-md border border-slate-200 bg-[var(--surface)] px-3 pr-9 text-sm font-medium outline-none focus:border-blue-500 dark:border-slate-700">{data.frameworks.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.score === null ? "N/A" : `${item.score}%`}</option>)}</select><ChevronDown className="pointer-events-none absolute bottom-3 right-3 size-4 text-slate-500" /></label></div><FrameworkSummary framework={framework} /><FilterBar filter={filter} setFilter={setFilter} query={query} setQuery={setQuery} /><div className="space-y-4">{controls.map((control) => <ControlCard key={control.id} control={control} />)}{controls.length === 0 && <EmptyPanel title="No matching controls" message="Adjust the status filter or search query." />}</div></div>;
}

function FilterBar({ filter, setFilter, query, setQuery }: { filter: StatusFilter; setFilter: (value: StatusFilter) => void; query: string; setQuery: (value: string) => void }) {
  return <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div className="flex flex-wrap gap-2">{(["all", "open", "partial", "passed"] as StatusFilter[]).map((item) => <button key={item} onClick={() => setFilter(item)} className={`h-9 rounded-md px-3 text-xs font-semibold capitalize transition ${filter === item ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950" : "bg-[var(--surface)] text-slate-600 shadow-sm dark:text-slate-300"}`}>{item === "passed" ? "Implemented" : item}</button>)}</div><label className="relative block sm:w-80"><Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search controls or references" className="h-9 w-full rounded-md border border-slate-200 bg-[var(--surface)] pl-9 pr-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700" /></label></div>;
}

function ActionsView({ data }: { data: ComplianceData }) {
  const [filter, setFilter] = useState<StatusFilter>("open");
  const [query, setQuery] = useState("");
  const controls = data.technicalControls.filter((control) => (filter === "all" || control.status === filter) && `${control.title} ${control.category} ${control.service} ${control.threats.join(" ")}`.toLowerCase().includes(query.toLowerCase()));
  const potential = controls.reduce((sum, item) => sum + Math.max(0, item.maxScore - item.score), 0);
  return <div className="space-y-6"><div className="grid gap-4 sm:grid-cols-3"><MiniMetric label="Visible actions" value={controls.length} /><MiniMetric label="Potential points" value={Number(potential.toFixed(1))} /><MiniMetric label="Services affected" value={new Set(controls.map((item) => item.service)).size} /></div><FilterBar filter={filter} setFilter={setFilter} query={query} setQuery={setQuery} /><div className="space-y-4">{controls.map((control) => <ControlCard key={control.id} control={control} />)}{controls.length === 0 && <EmptyPanel title="No matching actions" message="No live Secure Score controls match the current filters." />}</div></div>;
}

function EvidenceView({ data }: { data: ComplianceData }) {
  const ready = data.evidenceSources.filter((item) => item.state === "ready").length;
  return <div className="space-y-6"><div className="grid gap-5 lg:grid-cols-[240px_minmax(0,1fr)]"><section className="surface-panel grid min-h-52 place-items-center p-5"><ScoreRing score={Math.round((ready / Math.max(1, data.evidenceSources.length)) * 100)} label="Availability" /></section><section className="surface-panel p-5 sm:p-6"><h2 className="text-sm font-semibold">Evidence source health</h2><p className="mt-1 text-xs text-slate-500">Only live Graph results are counted as available evidence</p><div className="mt-5 divide-y divide-slate-200 dark:divide-slate-800">{data.evidenceSources.map((source) => <div key={source.id} className="flex items-start justify-between gap-4 py-4"><div><div className="flex items-center gap-2"><span className={`size-2 rounded-full ${source.state === "ready" ? "bg-emerald-500" : "bg-amber-500"}`} /><p className="text-sm font-medium">{source.name}</p></div><p className="mt-1 pl-4 text-xs leading-5 text-slate-500">{source.summary}</p></div><span className="shrink-0 text-sm font-semibold tabular-nums">{source.records ?? "N/A"}</span></div>)}</div></section></div><section className="surface-panel p-5 sm:p-6"><div className="flex gap-3"><Activity className="mt-0.5 size-5 shrink-0 text-blue-600" /><div><h2 className="text-sm font-semibold">Testing model</h2><p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">Cloptyx uses current Microsoft Graph and Secure Score signals as technical evidence. Manual implementation notes, owners, uploaded documents, testing results, and Microsoft-managed actions remain in Compliance Manager because Microsoft does not expose those records through a supported extraction API.</p></div></div></section></div>;
}

function CoverageView({ data }: { data: ComplianceData }) {
  return <div className="grid gap-5 xl:grid-cols-2"><ChartPanel title="Controls by category" description="Technical controls grouped by Microsoft control category" data={data.categories} /><ChartPanel title="Controls by service" description="Microsoft services represented in the available control profiles" data={data.services} /></div>;
}

function ChartPanel({ title, description, data }: { title: string; description: string; data: Array<{ name: string; value: number }> }) {
  const values = data.flatMap((item) => {
    const name = typeof item?.name === "string" ? item.name.trim() : "";
    const value = typeof item?.value === "number" ? item.value : Number(item?.value);
    return name && Number.isFinite(value) && value > 0 ? [{ name, value }] : [];
  }).sort((a, b) => b.value - a.value).slice(0, 10);
  const maximum = values.length ? Math.max(...values.map((item) => item.value)) : 0;
  return <section className="surface-panel min-w-0 p-5 sm:p-6"><h2 className="text-sm font-semibold">{title}</h2><p className="mt-1 text-xs text-slate-500">{description}</p>{values.length && maximum > 0 ? <div className="mt-6 space-y-4" role="img" aria-label={`${title}. ${values.map((item) => `${item.name}: ${item.value}`).join(", ")}`}>{values.map((item) => <div key={item.name} className="grid min-w-0 grid-cols-[minmax(90px,0.45fr)_minmax(120px,1fr)_36px] items-center gap-3"><span className="truncate text-xs font-medium text-slate-700 dark:text-slate-300" title={item.name}>{item.name}</span><div className="h-3 overflow-hidden rounded-sm bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-sm bg-blue-600 transition-[width] duration-300" style={{ width: `${Math.max(4, (item.value / maximum) * 100)}%` }} /></div><span className="text-right text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">{item.value}</span></div>)}</div> : <div className="grid h-64 place-items-center text-sm text-slate-500">Coverage data unavailable</div>}</section>;
}

const purviewCapabilities = [
  { title: "Assessments", text: "Create assessment groups, select services, track controls, and measure regulation-specific progress." },
  { title: "Regulations", text: "Browse included and premium templates, activate regulations, and build custom templates from PDFs or blank definitions." },
  { title: "Improvement actions", text: "Assign owners, update implementation and testing status, add notes, and prioritize score impact." },
  { title: "Evidence & testing", text: "Upload evidence, record test results, configure automatic testing, and preserve action history." },
  { title: "Reports & bulk updates", text: "Export actions, prepare audit reports, and import supported action updates through Microsoft templates." },
  { title: "Multicloud & connectors", text: "Connect supported services and Defender for Cloud subscriptions for broader automated monitoring." },
  { title: "Roles & access", text: "Control administration, assessment, contribution, and read-only access through Purview roles." },
  { title: "Compliance score", text: "Use Microsoft’s risk-based score across customer-managed and Microsoft-managed improvement actions." },
];

function PurviewView() {
  return <div className="space-y-6"><section className="surface-panel flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"><div><p className="text-xs font-semibold uppercase text-blue-700 dark:text-blue-300">Native management plane</p><h2 className="mt-2 text-lg font-semibold">Microsoft Purview Compliance Manager</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-300">Use Cloptyx for the live Graph-backed views in this workspace. Open Purview when you need to create or update assessments, owners, evidence, tests, templates, connectors, or reports.</p></div><a href="https://purview.microsoft.com/compliancemanager" target="_blank" rel="noreferrer" className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700">Open Purview<ExternalLink className="size-4" /></a></section><div className="grid gap-4 md:grid-cols-2">{purviewCapabilities.map((item) => <article key={item.title} className="surface-panel p-5"><div className="flex items-start gap-3"><ClipboardCheck className="mt-0.5 size-4 shrink-0 text-blue-600" /><div><h3 className="text-sm font-semibold">{item.title}</h3><p className="mt-2 text-xs leading-5 text-slate-500">{item.text}</p><span className="mt-3 inline-flex rounded bg-slate-100 px-2 py-1 text-[10px] font-semibold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">Managed in Purview</span></div></div></article>)}</div></div>;
}

function MiniMetric({ label, value }: { label: string; value: string | number }) {
  return <div className="surface-panel p-5"><p className="text-xs text-slate-500">{label}</p><p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p></div>;
}

function EmptyPanel({ title, message }: { title: string; message: string }) {
  return <div className="surface-panel grid min-h-40 place-items-center p-6 text-center"><div><CircleAlert className="mx-auto size-5 text-slate-400" /><p className="mt-3 text-sm font-semibold">{title}</p><p className="mt-1 text-xs text-slate-500">{message}</p></div></div>;
}

export function ComplianceWorkspace({ data }: { data: ComplianceData }) {
  const [view, setView] = useState<ViewId>("overview");
  const content = useMemo(() => {
    if (view === "regulations") return <RegulationsView data={data} />;
    if (view === "actions") return <ActionsView data={data} />;
    if (view === "evidence") return <EvidenceView data={data} />;
    if (view === "coverage") return <CoverageView data={data} />;
    if (view === "purview") return <PurviewView />;
    return <OverviewView data={data} />;
  }, [data, view]);
  return <section className="space-y-6"><nav aria-label="Compliance report views" className="app-scrollbar flex gap-1 overflow-x-auto border-b border-slate-200 pb-px dark:border-slate-800">{views.map((item) => <button key={item.id} onClick={() => setView(item.id)} aria-current={view === item.id ? "page" : undefined} className={`flex h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-xs font-semibold transition ${view === item.id ? "border-blue-600 text-blue-700 dark:text-blue-300" : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white"}`}><item.icon className="size-4" />{item.label}</button>)}</nav>{content}</section>;
}
