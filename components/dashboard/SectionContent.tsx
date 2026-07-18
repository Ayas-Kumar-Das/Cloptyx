"use client";

import dynamic from "next/dynamic";
import { ExternalLink, LoaderCircle, ShieldCheck } from "lucide-react";
import { DataTable } from "@/components/tables/DataTable";
import { ComplianceWorkspace } from "./ComplianceWorkspace";
import { MetricCard } from "./MetricCard";
import { StatePanel } from "./StatePanel";
import type { DashboardSectionModel } from "@/lib/graph/types";

const DashboardCharts = dynamic(() => import("@/components/charts/DashboardCharts").then((module) => module.DashboardCharts), {
  ssr: false,
  loading: () => <div className="surface-panel grid min-h-64 place-items-center text-center"><div><LoaderCircle className="mx-auto size-5 animate-spin text-blue-600 dark:text-blue-400" /><p className="mt-3 text-sm text-slate-500">Loading visualizations...</p></div></div>,
});

function Metrics({ model }: { model: DashboardSectionModel }) {
  return <section aria-label="Summary metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{model.metrics.map((item) => <MetricCard key={item.id} metric={item} />)}</section>;
}

function Table({ model, title }: { model: DashboardSectionModel; title: string }) {
  return <section className="min-w-0"><div className="mb-4"><h2 className="text-base font-semibold text-slate-950 dark:text-white">{title}</h2><p className="mt-1 text-xs leading-5 text-slate-500">Search, filter, inspect, and export the live records returned for this module.</p></div>{model.rows.length ? <DataTable rows={model.rows} /> : <StatePanel state="empty" message="No detailed records were returned for this section." />}</section>;
}

function PurviewPanel() {
  return <section className="surface-panel flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"><div className="flex min-w-0 gap-4"><div className="grid size-10 shrink-0 place-items-center rounded-md bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300"><ShieldCheck className="size-5" aria-hidden="true" /></div><div><h2 className="text-base font-semibold text-slate-950 dark:text-white">Microsoft Purview Compliance Manager</h2><p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-300">Cloptyx combines the supported live Graph evidence below. Native compliance scores, assessments, regulatory templates, improvement actions, testing, and evidence are managed in Microsoft Purview because Microsoft does not expose those Compliance Manager analytics for extraction through a supported API.</p></div></div><a href="https://purview.microsoft.com/" target="_blank" rel="noreferrer" className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md bg-blue-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:ring-offset-slate-950">Open Microsoft Purview<ExternalLink className="size-4" aria-hidden="true" /></a></section>;
}

export function SectionContent({ model }: { model: DashboardSectionModel }) {
  if (model.state !== "ready") return <StatePanel state={model.state} message={model.message} />;
  const activity = ["audit-logs", "recent-activity", "notifications"].includes(model.section);
  const security = ["secure-score", "critical-findings", "recommendations", "executive-summary"].includes(model.section);
  const overview = model.section === "overview";
  const policy = ["conditional-access", "device-configuration", "security-baselines"].includes(model.section);
  const inventory = ["users", "guest-users", "devices", "applications", "service-principals", "app-registrations", "app-credentials", "licenses", "groups", "domains", "intune-applications"].includes(model.section);

  if (overview) return <div className="space-y-8"><Metrics model={model} /><div><div className="mb-4"><h2 className="text-base font-semibold">Tenant posture signals</h2><p className="mt-1 text-xs text-slate-500">Live indicators that provide the fastest view of tenant health and coverage.</p></div><DashboardCharts charts={model.charts} /></div><Table model={model} title="Areas requiring context" /></div>;
  if (activity) return <div className="space-y-7"><div><h2 className="mb-4 text-base font-semibold">Change patterns</h2><DashboardCharts charts={model.charts} /></div><Metrics model={model} /><Table model={model} title="Activity timeline" /></div>;
  if (model.section === "compliance-report") return <div className="space-y-7"><Metrics model={model} />{model.compliance && <ComplianceWorkspace frameworks={model.compliance.frameworks} sourceNote={model.compliance.sourceNote} />}<DashboardCharts charts={model.charts} /><Table model={model} title="Supporting tenant evidence" /><PurviewPanel /></div>;
  if (security) return <div className="space-y-7"><Metrics model={model} /><DashboardCharts charts={model.charts} /><Table model={model} title={model.section === "secure-score" ? "Scored controls" : model.section === "critical-findings" ? "Open control gaps" : "Priority actions"} /></div>;
  if (policy) return <div className="space-y-7"><Metrics model={model} /><DashboardCharts charts={model.charts} /><Table model={model} title="Policy inventory" /></div>;
  if (inventory) return <div className="space-y-7"><Metrics model={model} /><Table model={model} title="Inventory" /><DashboardCharts charts={model.charts} /></div>;
  return <div className="space-y-7"><Metrics model={model} /><DashboardCharts charts={model.charts} /><Table model={model} title="Details" /></div>;
}
