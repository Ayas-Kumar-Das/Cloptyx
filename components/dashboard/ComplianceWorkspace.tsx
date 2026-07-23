"use client";

import {
  Pulse as Activity,
  ChartBar as BarChart3,
  CaretDown as ChevronDown,
  CaretLeft as ChevronLeft,
  CaretRight as ChevronRight,
  WarningCircle as CircleAlert,
  ClipboardText as ClipboardCheck,
  Database,
  DownloadSimple as Download,
  ArrowSquareOut as ExternalLink,
  Eye,
  FileText as FileCheck2,
  FileJs as FileJson,
  Gauge as LayoutDashboard,
  ListChecks,
  ShieldCheck,
} from "@phosphor-icons/react/ssr";
import { useEffect, useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { safeSpreadsheetCell } from "@/lib/compliance/content";
import type { ComplianceControl, ComplianceControlStatus, ComplianceFramework, DashboardSectionModel } from "@/lib/graph/types";
import { SearchInput } from "@/components/forms/SearchInput";
import { DetailsDrawer } from "@/components/overlays/DetailsDrawer";

type ComplianceData = NonNullable<DashboardSectionModel["compliance"]>;
type ViewId = "overview" | "frameworks" | "settings" | "actions" | "evidence" | "coverage" | "purview";
type DrawerTab = "summary" | "evidence" | "recommendation" | "mappings" | "remediation" | "manual";

const views: Array<{ id: ViewId; label: string; icon: typeof LayoutDashboard }> = [
  { id: "overview", label: "Executive view", icon: LayoutDashboard },
  { id: "frameworks", label: "Framework assessments", icon: FileCheck2 },
  { id: "settings", label: "Settings", icon: ListChecks },
  { id: "actions", label: "Improvement actions", icon: ListChecks },
  { id: "evidence", label: "Evidence register", icon: Database },
  { id: "coverage", label: "Coverage", icon: BarChart3 },
  { id: "purview", label: "Purview tools", icon: ShieldCheck },
];

const statusLabel: Record<ComplianceControlStatus, string> = {
  passed: "Implemented",
  partial: "Partially implemented",
  open: "Not implemented",
  notApplicable: "Not applicable",
  manual: "Manual verification required",
  evidenceUnavailable: "Evidence unavailable",
  permissionRequired: "Permission required",
  licenseRequired: "License required",
  error: "Assessment error",
};

const statusStyle: Record<ComplianceControlStatus, string> = {
  passed: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
  partial: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
  open: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300",
  notApplicable: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  manual: "bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300",
  evidenceUnavailable: "bg-orange-50 text-orange-700 dark:bg-orange-500/10 dark:text-orange-300",
  permissionRequired: "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300",
  licenseRequired: "bg-cyan-50 text-cyan-700 dark:bg-cyan-500/10 dark:text-cyan-300",
  error: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300",
};

const frameworkCatalog = [
  "NIST Cybersecurity Framework", "NIST SP 800-53", "CIS Microsoft 365 Foundations Benchmark", "CIS Controls",
  "HIPAA Security Rule", "ISO 27001", "SOC 2", "PCI DSS", "GDPR", "Microsoft Cloud Security Benchmark",
  "Zero Trust baseline", "CMMC", "Custom Cloptyx baseline",
];

const tooltipStyle = { backgroundColor: "var(--surface-raised)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--text)", fontSize: 12 };

function downloadFile(name: string, type: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}

function exportControls(controls: ComplianceControl[], format: "csv" | "json") {
  if (format === "json") {
    downloadFile("cloptyx-compliance-controls.json", "application/json", JSON.stringify(controls, null, 2));
    return;
  }
  const headers = ["Control ID", "Control", "Status", "Severity", "Service", "Current state", "Expected state", "Frameworks", "Evidence source", "Assessed at"];
  const rows = controls.map((control) => [control.id, control.title, statusLabel[control.status], control.severity, control.service, control.currentState, control.expectedState, control.frameworks.join("; "), control.evidenceSource, control.evidenceTimestamp]);
  const csv = [headers, ...rows].map((row) => row.map((value) => `"${safeSpreadsheetCell(value).replace(/"/g, '""')}"`).join(",")).join("\r\n");
  downloadFile("cloptyx-compliance-controls.csv", "text/csv;charset=utf-8", csv);
}

function xmlCell(value: unknown) {
  const text = safeSpreadsheetCell(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  return `<Cell><Data ss:Type="String">${text}</Data></Cell>`;
}

function xmlSheet(name: string, rows: unknown[][]) {
  return `<Worksheet ss:Name="${name}"><Table>${rows.map((row) => `<Row>${row.map(xmlCell).join("")}</Row>`).join("")}</Table></Worksheet>`;
}

function exportWorkbook(data: ComplianceData) {
  const controls = data.technicalControls;
  const sheets = [
    xmlSheet("Summary", [["Metric", "Value"], ["Technical controls", controls.length], ["Mapped frameworks", data.frameworks.length], ["Implemented", controls.filter((item) => item.status === "passed").length], ["Partial", controls.filter((item) => item.status === "partial").length], ["Open", controls.filter((item) => item.status === "open").length]]),
    xmlSheet("Controls", [["Control ID", "Control", "Status", "Severity", "Service", "Current state", "Expected state"], ...controls.map((item) => [item.id, item.title, statusLabel[item.status], item.severity, item.service, item.currentState, item.expectedState])]),
    xmlSheet("Improvement actions", [["Control ID", "Action", "Potential points", "Effort", "Status"], ...controls.filter((item) => item.status !== "passed").map((item) => [item.id, item.recommendation ?? "Unavailable", Math.max(0, item.maxScore - item.score), item.implementationCost ?? "Unavailable", item.remediationStatus])]),
    xmlSheet("Evidence", [["Source", "State", "Records", "Summary"], ...data.evidenceSources.map((item) => [item.name, item.state, item.records ?? "Unavailable", item.summary])]),
    xmlSheet("Manual assessments", [["Status", "Note"], ["Not configured", "Persistent tenant storage and reviewer workflow are required."]]),
    xmlSheet("Framework mappings", [["Framework", "Control ID", "Reference"], ...data.frameworks.flatMap((framework) => framework.controls.flatMap((control) => control.references.length ? control.references.map((reference) => [framework.name, control.id, reference.name]) : [[framework.name, control.id, "Reference not reported"]]))]),
    xmlSheet("Exceptions", [["Control ID", "Exception status"], ...controls.filter((item) => item.exceptionStatus !== "None").map((item) => [item.id, item.exceptionStatus])]),
    xmlSheet("Remediation plan", [["Control ID", "Priority", "Owner", "Due date", "Status"], ...controls.filter((item) => item.status !== "passed").map((item) => [item.id, item.severity, item.owner ?? "Unassigned", item.dueDate ?? "Not set", item.remediationStatus])]),
    xmlSheet("Data sources", [["Evidence source", "State", "Description"], ...data.evidenceSources.map((item) => [item.name, item.state, item.summary])]),
    xmlSheet("Assessment metadata", [["Field", "Value"], ["Product", "Cloptyx"], ["Assessment type", "Technical control readiness"], ["Source note", data.sourceNote], ["Generated", new Date().toISOString()] ]),
  ];
  const workbook = `<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">${sheets.join("")}</Workbook>`;
  downloadFile("cloptyx-compliance-assessment.xml", "application/vnd.ms-excel", workbook);
}

function printExecutiveReport(data: ComplianceData) {
  const popup = window.open("", "_blank");
  if (!popup) return;
  popup.opener = null;
  const controls = data.technicalControls;
  const implemented = controls.filter((item) => item.status === "passed").length;
  const readiness = controls.length ? Math.round((implemented / controls.length) * 100) : "Unavailable";
  const escape = (value: unknown) => String(value ?? "Unavailable").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  popup.document.write(`<!doctype html><html><head><title>Cloptyx Compliance Assessment</title><style>body{font-family:Arial,sans-serif;color:#172033;margin:48px}h1{font-size:28px}h2{font-size:18px;margin-top:28px}table{width:100%;border-collapse:collapse}th,td{border-bottom:1px solid #dbe2ea;padding:10px;text-align:left;font-size:12px}.note{padding:14px;background:#f3f6fa;font-size:12px;line-height:1.6}</style></head><body><h1>Cloptyx Compliance Assessment</h1><p>Generated ${escape(new Date().toLocaleString())}</p><div class="note">Technical readiness is not regulatory compliance, certification, or audit readiness. Results are limited to supported Microsoft Graph and Secure Score signals.</div><h2>Executive summary</h2><table><tr><th>Technical readiness</th><td>${escape(readiness)}${typeof readiness === "number" ? "%" : ""}</td></tr><tr><th>Technical controls</th><td>${controls.length}</td></tr><tr><th>Mapped frameworks</th><td>${data.frameworks.length}</td></tr><tr><th>Available evidence sources</th><td>${data.evidenceSources.filter((item) => item.state === "ready").length} of ${data.evidenceSources.length}</td></tr></table><h2>Priority findings</h2><table><tr><th>Control</th><th>Status</th><th>Severity</th><th>Service</th></tr>${controls.filter((item) => item.status !== "passed").slice(0, 25).map((item) => `<tr><td>${escape(item.title)}</td><td>${escape(statusLabel[item.status])}</td><td>${escape(item.severity)}</td><td>${escape(item.service)}</td></tr>`).join("")}</table><h2>Limitations</h2><p class="note">${escape(data.sourceNote)}</p></body></html>`);
  popup.document.close();
  popup.focus();
  popup.print();
}

function StatusBadge({ status }: { status: ComplianceControlStatus }) {
  return <span className={`inline-flex rounded px-2 py-1 text-[11px] font-semibold ${statusStyle[status]}`}>{statusLabel[status]}</span>;
}

function ScoreRing({ score, label }: { score: number | null; label: string }) {
  const value = typeof score === "number" && Number.isFinite(score) ? Math.max(0, Math.min(100, score)) : 0;
  return <div className="grid place-items-center"><div className="grid size-32 place-items-center rounded-full" style={{ background: `conic-gradient(var(--accent) ${value * 3.6}deg, var(--border) 0deg)` }}><div className="grid size-[104px] place-items-center rounded-full bg-[var(--surface-raised)] text-center"><div><p className="metric-value text-3xl font-semibold text-[var(--text-strong)]">{score === null ? "N/A" : `${value}%`}</p><p className="mt-1 font-mono text-[9px] font-semibold text-[var(--text-muted)]">{label.toUpperCase()}</p></div></div></div></div>;
}

function OutcomeBar({ controls }: { controls: ComplianceControl[] }) {
  const values = [
    { label: "Implemented", count: controls.filter((item) => item.status === "passed").length, color: "bg-emerald-500" },
    { label: "Partial", count: controls.filter((item) => item.status === "partial").length, color: "bg-amber-500" },
    { label: "Open", count: controls.filter((item) => item.status === "open").length, color: "bg-red-500" },
    { label: "Other", count: controls.filter((item) => !["passed", "partial", "open"].includes(item.status)).length, color: "bg-slate-400" },
  ];
  const total = controls.length;
  return <div><div className="flex h-3 overflow-hidden rounded-sm bg-slate-100 dark:bg-slate-800" aria-label={values.map((item) => `${item.label}: ${item.count}`).join(", ")}>{values.map((item) => total > 0 && item.count > 0 ? <span key={item.label} className={item.color} style={{ width: `${(item.count / total) * 100}%` }} /> : null)}</div><div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{values.map((item) => <div key={item.label}><div className="flex items-center gap-2"><span className={`size-2 rounded-sm ${item.color}`} /><span className="text-[11px] text-slate-500">{item.label}</span></div><p className="mt-1 text-lg font-semibold tabular-nums">{item.count}</p></div>)}</div></div>;
}

function ExecutiveView({ data }: { data: ComplianceData }) {
  const controls = data.technicalControls;
  const implemented = controls.filter((item) => item.status === "passed").length;
  const readiness = controls.length ? Math.round((implemented / controls.length) * 100) : null;
  const evidenceReady = data.evidenceSources.filter((item) => item.state === "ready").length;
  const priorities = controls.filter((item) => item.status !== "passed").sort((a, b) => (b.maxScore - b.score) - (a.maxScore - a.score)).slice(0, 5);
  const scoreHistory = data.scoreHistory.filter((item) => Number.isFinite(item.value));
  return <div className="space-y-6"><div className="grid gap-5 xl:grid-cols-[240px_minmax(0,1fr)]"><section className="surface-panel grid min-h-60 place-items-center p-6"><ScoreRing score={readiness} label="Technical readiness" /></section><section className="surface-panel p-5 sm:p-6"><h2 className="text-sm font-semibold">Tenant technical control posture</h2><p className="mt-1 text-xs text-slate-500">This is not a regulatory compliance score or certification.</p><div className="mt-7"><OutcomeBar controls={controls} /></div><div className="mt-6 grid gap-3 border-t border-slate-200 pt-5 sm:grid-cols-3 dark:border-slate-800"><MiniMetric label="Mapped frameworks" value={data.frameworks.length} /><MiniMetric label="Evidence sources available" value={`${evidenceReady} / ${data.evidenceSources.length}`} /><MiniMetric label="High priority actions" value={priorities.filter((item) => ["Critical", "High"].includes(item.severity)).length} embedded /></div></section></div><div className="grid gap-5 xl:grid-cols-2"><NativeBars title="Framework technical readiness" description="Only frameworks with explicit Microsoft mappings are shown" data={data.frameworks.flatMap((item) => item.score === null ? [] : [{ name: item.name, value: item.score }])} suffix="%" /><section className="surface-panel min-w-0 p-5 sm:p-6"><h2 className="text-sm font-semibold">Microsoft Secure Score trend</h2><p className="mt-1 text-xs text-slate-500">Security posture trend, not compliance readiness</p><div className="mt-5 h-64">{scoreHistory.length ? <ResponsiveContainer width="100%" height="100%"><LineChart data={scoreHistory}><CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "var(--text-muted)" }} /><YAxis domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "var(--text-muted)" }} /><Tooltip formatter={(value) => [`${value}%`, "Secure Score"]} contentStyle={tooltipStyle} /><Line dataKey="value" stroke="#0a4174" strokeWidth={2.5} dot={false} /></LineChart></ResponsiveContainer> : <EmptyMessage message="Score history unavailable" />}</div></section></div><section><div className="mb-4"><h2 className="text-sm font-semibold">Recommended next actions</h2><p className="mt-1 text-xs text-slate-500">Highest remaining Secure Score opportunities</p></div><ControlMatrix controls={priorities} compact /></section></div>;
}

function FrameworksView({ data }: { data: ComplianceData }) {
  const [selected, setSelected] = useState<ComplianceFramework | null>(null);
  if (selected) return <FrameworkDetail framework={selected} back={() => setSelected(null)} />;
  const mapped = new Map(data.frameworks.map((item) => [item.name.toLowerCase(), item]));
  const catalog = frameworkCatalog.map((name) => ({ name, framework: mapped.get(name.toLowerCase()) }));
  data.frameworks.forEach((framework) => { if (!catalog.some((item) => item.framework?.id === framework.id)) catalog.unshift({ name: framework.name, framework }); });
  return <div className="space-y-5"><div className="surface-panel p-5"><h2 className="text-sm font-semibold">Framework catalog</h2><p className="mt-1 text-xs leading-5 text-slate-500">Cloptyx mappings are supporting technical mappings based on cited publisher references. They are not complete framework assessments or legal compliance determinations.</p></div><div className="grid gap-4 lg:grid-cols-2">{catalog.map(({ name, framework }) => <FrameworkCard key={name} name={name} framework={framework} open={() => framework && setSelected(framework)} />)}</div></div>;
}

function FrameworkCard({ name, framework, open }: { name: string; framework?: ComplianceFramework; open: () => void }) {
  if (!framework) return <article className="surface-panel p-5"><div className="flex items-start justify-between gap-4"><div><h3 className="text-sm font-semibold">{name}</h3><p className="mt-2 text-xs leading-5 text-slate-500">No verified Cloptyx or Microsoft Graph mappings are configured.</p></div><span className="rounded bg-slate-100 px-2 py-1 text-[10px] font-semibold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">Not configured</span></div></article>;
  return <article className="surface-panel p-5"><div className="flex items-start justify-between gap-4"><div><h3 className="text-sm font-semibold">{framework.name}</h3><p className="mt-1 text-xs text-slate-500">{framework.version}</p></div><span className="rounded bg-amber-50 px-2 py-1 text-[10px] font-semibold uppercase text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">Partially assessable</span></div><div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3"><MiniMetric label="Technical readiness" value={framework.score === null ? "N/A" : `${framework.score}%`} embedded /><MiniMetric label="Assessment coverage" value={framework.assessmentCoverage === null ? "N/A" : `${framework.assessmentCoverage}%`} embedded /><MiniMetric label="Evidence completeness" value={framework.evidenceCompleteness === null ? "N/A" : `${framework.evidenceCompleteness}%`} embedded /></div><button type="button" onClick={open} className="mt-5 inline-flex h-9 items-center rounded-md bg-blue-600 px-3 text-xs font-semibold text-white">Open framework assessment</button><p className="mt-4 text-[11px] leading-5 text-slate-500">Source: {framework.source}</p><p className="mt-1 text-[11px] leading-5 text-slate-500">Technical readiness is configuration alignment over assessed controls, not certification or legal compliance.</p></article>;
}

function FrameworkDetail({ framework, back }: { framework: ComplianceFramework; back: () => void }) {
  const [tab, setTab] = useState("summary"); const tabs = ["summary", "controls", "settings", "evidence", "recommendations", "manual validation", "history"];
  const content = tab === "controls" || tab === "settings" ? <ControlMatrix controls={framework.controls} /> : tab === "evidence" ? <ControlMatrix controls={framework.controls.filter((control) => Boolean(control.evidence))} compact /> : tab === "recommendations" ? <ControlMatrix controls={framework.controls.filter((control) => control.status !== "passed")} /> : tab === "manual validation" ? <Notice text="The imported supporting mappings do not replace framework-wide manual validation. Requirements without verified technical checks remain outside the readiness calculation." /> : tab === "history" ? <EmptyMessage message="Trend data will become available after additional assessments." /> : <div className="space-y-5"><div className="grid gap-4 sm:grid-cols-3"><section className="surface-panel grid place-items-center p-5"><ScoreRing score={framework.score} label="Technical readiness" /></section><section className="surface-panel p-5"><MiniMetric label="Assessment coverage" value={framework.assessmentCoverage === null ? "N/A" : `${framework.assessmentCoverage}%`} embedded /><MiniMetric label="Evidence completeness" value={framework.evidenceCompleteness === null ? "N/A" : `${framework.evidenceCompleteness}%`} embedded /><div className="mt-6"><OutcomeBar controls={framework.controls} /></div></section><NativeBars title="Controls by service" description="Click a service in the controls table to inspect evidence" data={[...new Map(framework.controls.map((control) => [control.service, framework.controls.filter((item) => item.service === control.service).length]))].map(([name, value]) => ({ name, value }))} /></div><ControlMatrix controls={framework.controls.filter((control) => control.status !== "passed").slice(0, 10)} compact /></div>;
  return <div className="space-y-5"><button type="button" onClick={back} className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 px-3 text-xs font-semibold dark:border-slate-700"><ChevronLeft className="size-4" />Framework catalog</button><header><h2 className="text-xl font-semibold">{framework.name}</h2><p className="mt-1 text-sm text-slate-500">{framework.version} | {framework.source}</p></header><nav className="app-scrollbar flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-800">{tabs.map((item) => <button key={item} onClick={() => setTab(item)} className={`h-10 shrink-0 border-b-2 px-3 text-xs font-semibold capitalize ${tab === item ? "border-blue-600 text-blue-700 dark:text-blue-300" : "border-transparent text-slate-500"}`}>{item}</button>)}</nav>{content}</div>;
}

function FrameworkSettingsView({ data }: { data: ComplianceData }) {
  const mapped = data.technicalControls.filter((control) => control.frameworks.length > 0);
  return <div className="space-y-5"><Notice text="Settings are shown only where Microsoft Secure Score returned a technical control and an explicit compliance mapping. Required licence, required role, and exact current policy value remain unavailable unless the source reports them." /><ControlMatrix controls={mapped} /></div>;
}

function ControlMatrix({ controls, compact = false }: { controls: ComplianceControl[]; compact?: boolean }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | ComplianceControlStatus>("all");
  const [severity, setSeverity] = useState("all");
  const [service, setService] = useState("all");
  const [pageSize, setPageSize] = useState(compact ? 5 : 25);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<ComplianceControl | null>(null);
  const services = useMemo(() => [...new Set(controls.map((item) => item.service))].sort(), [controls]);
  const filtered = useMemo(() => controls.filter((control) => {
    const text = `${control.id} ${control.title} ${control.category} ${control.service} ${control.frameworks.join(" ")}`.toLowerCase();
    return text.includes(query.trim().toLowerCase()) && (status === "all" || control.status === status) && (severity === "all" || control.severity === severity) && (service === "all" || control.service === service);
  }).sort((a, b) => (b.maxScore - b.score) - (a.maxScore - a.score) || a.title.localeCompare(b.title)), [controls, query, service, severity, status]);
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice((Math.min(page, pages) - 1) * pageSize, Math.min(page, pages) * pageSize);
  useEffect(() => setPage(1), [pageSize, query, service, severity, status]);
  return <div className="space-y-3"><div className="sticky top-0 z-10 flex flex-col gap-3 rounded-md border border-slate-200 bg-[var(--surface)] p-3 shadow-sm lg:flex-row lg:items-center dark:border-slate-700"><SearchInput value={query} onChange={setQuery} placeholder="Search controls, service, or framework" label="Search compliance controls" className="flex-1" /><Select value={status} onChange={(value) => setStatus(value as typeof status)} label="Status" options={["all", ...Object.keys(statusLabel)]} /><Select value={severity} onChange={setSeverity} label="Severity" options={["all", "Critical", "High", "Medium", "Low", "Informational"]} /><Select value={service} onChange={setService} label="Service" options={["all", ...services]} /><div className="flex gap-2"><IconButton label="Export CSV" onClick={() => exportControls(filtered, "csv")}><Download className="size-4" /></IconButton><IconButton label="Export JSON" onClick={() => exportControls(filtered, "json")}><FileJson className="size-4" /></IconButton></div></div><div className="overflow-hidden rounded-md border border-slate-200 dark:border-slate-700"><div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-xs"><thead className="bg-slate-50 text-slate-500 dark:bg-slate-900"><tr><th className="px-4 py-3 font-semibold">Control</th><th className="px-3 py-3 font-semibold">Status</th><th className="px-3 py-3 font-semibold">Severity</th><th className="hidden px-3 py-3 font-semibold md:table-cell">Evidence</th><th className="hidden px-3 py-3 font-semibold lg:table-cell">Service</th><th className="w-16 px-3 py-3 text-right font-semibold">Action</th></tr></thead><tbody className="divide-y divide-slate-200 bg-[var(--surface)] dark:divide-slate-800">{visible.map((control) => <tr key={control.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/60"><td className="max-w-md px-4 py-3"><p className="font-semibold text-slate-900 dark:text-white">{control.title}</p><p className="mt-1 truncate text-[11px] text-slate-500">{control.id} | {control.category}{control.frameworks.length ? ` | Mapped to ${control.frameworks.length} framework${control.frameworks.length === 1 ? "" : "s"}` : ""}</p></td><td className="px-3 py-3"><StatusBadge status={control.status} /></td><td className="px-3 py-3 font-medium">{control.severity}</td><td className="hidden px-3 py-3 md:table-cell"><span className={control.evidence ? "text-emerald-700 dark:text-emerald-300" : "text-slate-500"}>{control.evidence ? control.confidence : "Unavailable"}</span></td><td className="hidden max-w-40 truncate px-3 py-3 lg:table-cell">{control.service}</td><td className="px-3 py-3 text-right"><IconButton label={`View ${control.title}`} onClick={() => setSelected(control)}><Eye className="size-4" /></IconButton></td></tr>)}</tbody></table></div>{!visible.length && <EmptyMessage message="No controls match the current filters." />}</div>{!compact && <Pagination page={Math.min(page, pages)} pages={pages} total={filtered.length} pageSize={pageSize} setPage={setPage} setPageSize={setPageSize} />}<DetailsDrawer open={Boolean(selected)} title={selected?.title ?? "Control details"} eyebrow="Compliance control" close={() => setSelected(null)}>{selected && <ControlDrawer control={selected} />}</DetailsDrawer></div>;
}

function ControlDrawer({ control }: { control: ComplianceControl }) {
  const [tab, setTab] = useState<DrawerTab>("summary");
  const tabs: DrawerTab[] = ["summary", "evidence", "recommendation", "mappings", "remediation", "manual"];
  return <div className="space-y-5"><p className="text-xs text-slate-500">{control.id}</p><nav className="app-scrollbar flex gap-1 overflow-x-auto border-b border-slate-200 pb-3 dark:border-slate-800">{tabs.map((item) => <button key={item} onClick={() => setTab(item)} className={`h-9 shrink-0 rounded-md px-3 text-xs font-semibold capitalize ${tab === item ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950" : "text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"}`}>{item}</button>)}</nav>{tab === "summary" && <><DetailGrid items={[["Status", statusLabel[control.status]], ["Severity", control.severity], ["Service", control.service], ["Confidence", control.confidence], ["Current state", control.currentState], ["Expected state", control.expectedState]]} /><TextBlock title="Control objective" value={control.objective} /><TextBlock title="Business impact" value={control.businessImpact} /><TextBlock title="Technical impact" value={control.technicalImpact} /></>}{tab === "evidence" && <><DetailGrid items={[["Assessment method", control.assessmentMethod], ["Evidence source", control.evidenceSource], ["Collected", validDate(control.evidenceTimestamp)], ["Confidence", control.confidence]]} /><TextBlock title="Actual returned evidence" value={control.evidence} /><Notice text="A successful Graph request confirms data availability only. It does not by itself prove regulatory compliance." /></>}{tab === "recommendation" && <><TextBlock title="Industry recommendation" value={control.recommendation} /><TextBlock title="Expected configuration" value={control.expectedState} />{control.recommendationLinks.map((link) => <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700 dark:text-blue-300">{link.label}<ExternalLink className="size-4" /></a>)}{!control.recommendation && <Notice text="Microsoft Graph did not return configuration guidance for this control." />}</>}{tab === "mappings" && <>{control.frameworks.length ? <ul className="space-y-2">{control.frameworks.map((item) => <li key={item} className="surface-panel p-3 text-sm">{item}</li>)}</ul> : <Notice text="No explicit framework mapping was returned for this technical control." />}</>}{tab === "remediation" && <><DetailGrid items={[["Effort", control.implementationCost ?? "Unavailable"], ["User impact", control.userImpact ?? "Unavailable"], ["Status", control.remediationStatus], ["Owner", control.owner ?? "Unassigned"], ["Due date", control.dueDate ?? "Not set"], ["Exception", control.exceptionStatus]]} />{control.actionUrl ? <a href={control.actionUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-md bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700">Open Microsoft guidance<ExternalLink className="size-4" /></a> : <Notice text="No safe Microsoft remediation link was returned." />}<Notice text="Cloptyx does not apply tenant changes from this workspace." /></>}{tab === "manual" && <><DetailGrid items={[["Manual status", "Not assessed"], ["Owner", control.owner ?? "Unassigned"], ["Due date", control.dueDate ?? "Not set"], ["Reviewer", "Not assigned"], ["Approval", "Not requested"], ["Compensating control", "Not recorded"]]} /><Notice text="Manual evidence upload, reviewer workflow, and exceptions require persistent tenant storage and are not yet configured. Manage verified records in Microsoft Purview until that backend is available." /></>}</div>;
}

function ActionsView({ data }: { data: ComplianceData }) {
  const controls = useMemo(() => [...new Map(data.technicalControls.map((control) => [control.id, control])).values()], [data.technicalControls]);
  return <div className="space-y-5"><div className="grid gap-4 sm:grid-cols-3"><MiniMetric label="Unique actions" value={controls.length} /><MiniMetric label="Open or partial" value={controls.filter((item) => item.status === "open" || item.status === "partial").length} /><MiniMetric label="Mapped controls" value={controls.filter((item) => item.frameworks.length > 0).length} /></div><ControlMatrix controls={controls} /></div>;
}

function EvidenceView({ data }: { data: ComplianceData }) {
  const ready = data.evidenceSources.filter((item) => item.state === "ready").length;
  return <div className="space-y-5"><div className="grid gap-5 lg:grid-cols-[240px_minmax(0,1fr)]"><section className="surface-panel grid min-h-52 place-items-center p-5"><ScoreRing score={data.evidenceSources.length ? Math.round((ready / data.evidenceSources.length) * 100) : null} label="Source availability" /></section><section className="surface-panel p-5 sm:p-6"><h2 className="text-sm font-semibold">Evidence source register</h2><p className="mt-1 text-xs text-slate-500">Availability is not the same as evidence completeness.</p><div className="mt-5 divide-y divide-slate-200 dark:divide-slate-800">{data.evidenceSources.map((source) => <div key={source.id} className="flex items-start justify-between gap-4 py-4"><div><div className="flex items-center gap-2"><span className={`size-2 rounded-full ${source.state === "ready" ? "bg-emerald-500" : "bg-amber-500"}`} /><p className="text-sm font-medium">{source.name}</p></div><p className="mt-1 pl-4 text-xs leading-5 text-slate-500">{source.summary}</p></div><div className="text-right"><p className="text-xs font-semibold capitalize">{source.state}</p><p className="mt-1 text-xs text-slate-500">{source.records ?? "Unavailable"}</p></div></div>)}</div></section></div><Notice text="Uploaded files, screenshots, auditor notes, test results, expiry dates, and manual evidence require persistent tenant storage. No such evidence is claimed by Cloptyx today." /></div>;
}

function CoverageView({ data }: { data: ComplianceData }) {
  return <div className="grid gap-5 xl:grid-cols-2"><NativeBars title="Controls by category" description="Microsoft Secure Score technical control categories" data={data.categories} /><NativeBars title="Controls by service" description="Microsoft services represented by returned control profiles" data={data.services} /></div>;
}

function NativeBars({ title, description, data, suffix = "" }: { title: string; description: string; data: Array<{ name: string; value: number }>; suffix?: string }) {
  const values = data.flatMap((item) => typeof item.name === "string" && Number.isFinite(item.value) && item.value > 0 ? [{ name: item.name.trim(), value: item.value }] : []).filter((item) => item.name).sort((a, b) => b.value - a.value).slice(0, 10);
  const maximum = values.length ? Math.max(...values.map((item) => item.value)) : 0;
  return <section className="surface-panel min-w-0 p-5 sm:p-6"><h2 className="text-sm font-semibold">{title}</h2><p className="mt-1 text-xs text-slate-500">{description}</p>{values.length && maximum > 0 ? <div className="mt-6 space-y-4" role="img" aria-label={`${title}. ${values.map((item) => `${item.name}: ${item.value}${suffix}`).join(", ")}`}>{values.map((item) => <button key={item.name} title={`${item.name}: ${item.value}${suffix}`} className="grid w-full min-w-0 grid-cols-[minmax(90px,0.45fr)_minmax(120px,1fr)_48px] items-center gap-3 text-left"><span className="truncate text-xs font-medium" title={item.name}>{item.name}</span><span className="h-3 overflow-hidden rounded-sm bg-slate-100 dark:bg-slate-800"><span className="block h-full rounded-sm bg-blue-600" style={{ width: `${Math.max(4, (item.value / maximum) * 100)}%` }} /></span><span className="text-right text-xs font-semibold tabular-nums">{item.value}{suffix}</span></button>)}</div> : <EmptyMessage message="Coverage data unavailable" />}</section>;
}

const purviewCapabilities = [
  ["Assessments", "Create assessments and manage assessment groups."],
  ["Improvement action ownership", "Assign owners and maintain workflow status."],
  ["Evidence and testing", "Upload evidence, record tests, and preserve action history."],
  ["Premium regulations", "Activate licensed regulation templates."],
  ["Connectors", "Manage supported multicloud and data connectors."],
  ["Native reports", "Produce Purview reports and supported bulk updates."],
];

function PurviewView() {
  return <div className="space-y-5"><section className="surface-panel flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"><div><p className="text-xs font-semibold uppercase text-blue-700 dark:text-blue-300">Microsoft management boundary</p><h2 className="mt-2 text-lg font-semibold">Microsoft Purview Compliance Manager</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-300">Cloptyx assesses supported Graph signals. Native Purview records remain in Purview because Microsoft does not provide a supported extraction API for Compliance Manager analytics.</p></div><a href="https://purview.microsoft.com/compliancemanager" target="_blank" rel="noopener noreferrer" className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700">Open Purview<ExternalLink className="size-4" /></a></section><div className="grid gap-4 md:grid-cols-2">{purviewCapabilities.map(([title, text]) => <article key={title} className="surface-panel p-5"><div className="flex gap-3"><ClipboardCheck className="mt-0.5 size-4 shrink-0 text-blue-600" /><div><h3 className="text-sm font-semibold">{title}</h3><p className="mt-2 text-xs leading-5 text-slate-500">{text}</p><span className="mt-3 inline-flex rounded bg-slate-100 px-2 py-1 text-[10px] font-semibold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">Managed in Purview</span></div></div></article>)}</div></div>;
}

function Pagination({ page, pages, total, pageSize, setPage, setPageSize }: { page: number; pages: number; total: number; pageSize: number; setPage: (value: number) => void; setPageSize: (value: number) => void }) {
  return <div className="flex flex-col gap-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between"><span>{total} results | Page {page} of {pages}</span><div className="flex items-center gap-2"><label>Rows <select value={pageSize} onChange={(event) => setPageSize(Number(event.target.value))} className="ml-1 h-8 rounded-md border border-slate-200 bg-[var(--surface)] px-2 dark:border-slate-700"><option>25</option><option>50</option><option>100</option></select></label><input aria-label="Jump to page" type="number" min={1} max={pages} value={page} onChange={(event) => setPage(Math.max(1, Math.min(pages, Number(event.target.value) || 1)))} className="h-8 w-16 rounded-md border border-slate-200 bg-[var(--surface)] px-2 dark:border-slate-700" /><IconButton label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft className="size-4" /></IconButton><IconButton label="Next page" disabled={page >= pages} onClick={() => setPage(page + 1)}><ChevronRight className="size-4" /></IconButton></div></div>;
}

function Select({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  return <label className="relative"><span className="sr-only">{label}</span><select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)} className="h-9 min-w-32 appearance-none rounded-md border border-slate-200 bg-[var(--surface)] px-3 pr-8 text-xs outline-none focus:border-blue-500 dark:border-slate-700">{options.map((item) => <option key={item} value={item}>{item === "all" ? `All ${label.toLowerCase()}` : statusLabel[item as ComplianceControlStatus] ?? item}</option>)}</select><ChevronDown className="pointer-events-none absolute right-2.5 top-2.5 size-4 text-slate-400" /></label>;
}

function IconButton({ label, onClick, children, disabled = false }: { label: string; onClick: () => void; children: React.ReactNode; disabled?: boolean }) {
  return <button type="button" title={label} aria-label={label} onClick={onClick} disabled={disabled} className="grid size-9 shrink-0 place-items-center rounded-md border border-slate-200 bg-[var(--surface)] text-slate-600 transition hover:border-blue-300 hover:text-blue-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300">{children}</button>;
}

function MiniMetric({ label, value, embedded = false }: { label: string; value: string | number; embedded?: boolean }) {
  return <div className={embedded ? "" : "surface-panel p-5"}><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-xl font-semibold tabular-nums">{value}</p></div>;
}

function DetailGrid({ items }: { items: Array<[string, string]> }) {
  return <dl className="grid gap-4 sm:grid-cols-2">{items.map(([label, value]) => <div key={label} className="surface-panel p-4"><dt className="text-[11px] font-semibold uppercase text-slate-500">{label}</dt><dd className="mt-2 text-sm leading-6">{value}</dd></div>)}</dl>;
}

function TextBlock({ title, value }: { title: string; value?: string }) {
  return <section><h3 className="text-xs font-semibold uppercase text-slate-500">{title}</h3><p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-700 dark:text-slate-300">{value || "Unavailable"}</p></section>;
}

function Notice({ text }: { text: string }) {
  return <div className="flex gap-3 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"><CircleAlert className="mt-0.5 size-4 shrink-0" />{text}</div>;
}

function EmptyMessage({ message }: { message: string }) {
  return <div className="grid min-h-40 place-items-center p-6 text-center"><div><Activity className="mx-auto size-5 text-slate-400" /><p className="mt-3 text-sm text-slate-500">{message}</p></div></div>;
}

function validDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unavailable" : date.toLocaleString();
}

export function ComplianceWorkspace({ data }: { data: ComplianceData }) {
  const [view, setView] = useState<ViewId>("overview");
  return <section className="space-y-6"><div className="flex flex-col gap-3 border-b border-[var(--border)] sm:flex-row sm:items-end sm:justify-between"><nav aria-label="Compliance report views" className="app-scrollbar flex min-w-0 gap-1 overflow-x-auto pb-px">{views.map((item) => <button key={item.id} onClick={() => setView(item.id)} aria-current={view === item.id ? "page" : undefined} className={`flex h-11 shrink-0 items-center gap-2 border-b-2 px-3 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${view === item.id ? "border-[var(--accent)] text-[var(--accent)]" : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-strong)]"}`}><item.icon className="size-4" weight={view === item.id ? "duotone" : "regular"} />{item.label}</button>)}</nav><div className="flex shrink-0 gap-2 pb-2"><button onClick={() => exportWorkbook(data)} className="inline-flex h-9 items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold transition hover:border-[var(--border-strong)]"><Download className="size-4 text-[var(--accent)]" weight="duotone" />Excel workbook</button><button onClick={() => printExecutiveReport(data)} className="inline-flex h-9 items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold transition hover:border-[var(--border-strong)]"><FileCheck2 className="size-4 text-[var(--accent)]" weight="duotone" />Print or PDF</button></div></div>{view === "frameworks" ? <FrameworksView data={data} /> : view === "settings" ? <FrameworkSettingsView data={data} /> : view === "actions" ? <ActionsView data={data} /> : view === "evidence" ? <EvidenceView data={data} /> : view === "coverage" ? <CoverageView data={data} /> : view === "purview" ? <PurviewView /> : <ExecutiveView data={data} />}</section>;
}
