"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useSearchParams } from "next/navigation";
import { CircleNotch } from "@phosphor-icons/react/ssr";
import { useState } from "react";
import { DataTable } from "@/components/tables/DataTable";
import { FindingsTable } from "@/components/tables/FindingsTable";
import { LicenceTable } from "@/components/tables/LicenceTable";
import { RecommendationsTable } from "@/components/tables/RecommendationsTable";
import { MissingPermissionPanel, PermissionCenter } from "@/components/dashboard/PermissionAccess";
import { UsersTable } from "@/components/tables/UsersTable";
import { InteractiveBarChart } from "@/components/charts/InteractiveBarChart";
import { IntelligenceCanvas } from "@/components/charts/IntelligenceCanvas";
import { ComplianceWorkspace } from "./ComplianceWorkspace";
import { MetricCard } from "./MetricCard";
import { PlatformWorkspace } from "./PlatformWorkspace";
import { StatePanel } from "./StatePanel";
import { MagicBento } from "./MagicBento";
import type { DashboardSectionModel } from "@/lib/graph/types";

const DashboardCharts = dynamic(() => import("@/components/charts/DashboardCharts").then((module) => module.DashboardCharts), {
  ssr: false,
  loading: () => <div className="surface-panel grid min-h-64 place-items-center text-center"><div><CircleNotch className="mx-auto size-5 animate-spin text-[var(--accent)]" weight="bold" /><p className="mt-3 text-sm text-[var(--text-muted)]">Loading visualizations...</p></div></div>,
});

const executiveMetricRoutes: Record<string, string> = { posture: "compliance-report", secureScore: "secure-score", risks: "critical-findings", actions: "recommendations", devices: "device-compliance", licences: "licenses", confidence: "compliance-report" };

function Metrics({ model }: { model: DashboardSectionModel }) {
  return <section className="dashboard-kpi-container metric-deck" aria-label="Summary metrics"><div className="metric-deck-heading"><h2>At a glance</h2><span>{model.metrics.length} indicators</span></div><MagicBento className="dashboard-kpi-grid">{model.metrics.map((item) => <MetricCard key={item.id} metric={item} href={model.section === "executive-summary" && executiveMetricRoutes[item.id] ? `/dashboard/${executiveMetricRoutes[item.id]}` : undefined} />)}</MagicBento></section>;
}

function Table({ model, title, initialStatus = "all" }: { model: DashboardSectionModel; title: string; initialStatus?: string }) {
  return <section className="min-w-0"><div className="ledger-heading"><div><h2>{title}</h2><p>{model.rows.length} live records</p></div><p className="hidden text-xs leading-5 text-[var(--text-muted)] md:block">Search, filter, inspect, and export.</p></div>{model.rows.length ? <DataTable key={initialStatus} rows={model.rows} initialStatus={initialStatus} /> : <StatePanel state="empty" message="No detailed records were returned for this section." />}</section>;
}

function GenericModuleContent({ model, title }: { model: DashboardSectionModel; title: string }) {
  const [status, setStatus] = useState<string | null>(null);
  return <div className="space-y-7"><Metrics model={model} /><IntelligenceCanvas model={model} selectedStatus={status} onStatusSelect={setStatus} /><Table model={model} title={title} initialStatus={status ?? "all"} /></div>;
}

function UsersContent({ model }: { model: DashboardSectionModel }) {
  const [type, setType] = useState<string | null>(null);
  return <div className="space-y-7"><Metrics model={model} />{model.charts.donut && <InteractiveBarChart title="Member and guest accounts" description="Compare account types and select one to filter the inventory." data={model.charts.donut.data} selected={type} onSelect={(value) => setType((current) => current === value ? null : value.slice(0, -1))} />}{model.users ? <UsersTable key={type ?? "all"} users={model.users} initialType={type ?? "all"} /> : <StatePanel state="empty" message="User inventory was not returned." />}</div>;
}

function LicencesContent({ model }: { model: DashboardSectionModel }) {
  const [state, setState] = useState<string | null>(null);
  const stateData = model.licences ? [...new Set(model.licences.flatMap((item) => item.capabilityStatus ? [item.capabilityStatus] : []))].map((name) => ({ name, value: model.licences!.filter((item) => item.capabilityStatus === name).length })) : [];
  return <div className="space-y-7"><Metrics model={model} />{stateData.length > 0 && <InteractiveBarChart title="Subscriptions by capability state" description="Compare subscription states and select one to filter the SKU inventory." data={stateData} selected={state} onSelect={(value) => setState((current) => current === value ? null : value)} />}{model.licences ? <LicenceTable key={state ?? "all"} licences={model.licences} initialState={state ?? "all"} /> : <StatePanel state="empty" message="Licence inventory was not returned." />}</div>;
}

function FindingsContent({ model }: { model: DashboardSectionModel }) {
  const params = useSearchParams();
  const [severity, setSeverity] = useState<string | null>(params.get("severity"));
  return <div className="space-y-7"><Metrics model={model} />{model.charts.donut && <InteractiveBarChart title="Findings by severity" description="Compare classified findings and select a severity to filter the table." data={model.charts.donut.data} selected={severity} onSelect={(value) => setSeverity((current) => current === value ? null : value)} />}{model.findings ? <FindingsTable key={severity ?? "all"} findings={model.findings} initialSeverity={severity ?? "all"} /> : <StatePanel state="empty" message="No classified findings were returned." />}</div>;
}

function RecommendationsContent({ model }: { model: DashboardSectionModel }) {
  const params = useSearchParams();
  const [service, setService] = useState<string | null>(params.get("service"));
  return <div className="space-y-7"><Metrics model={model} />{model.charts.bar && <InteractiveBarChart title="Recommendations by Microsoft service" description="Compare action volume and select a service to filter the table." data={model.charts.bar.data} selected={service} onSelect={(value) => setService((current) => current === value ? null : value)} />}{model.recommendations ? <RecommendationsTable key={service ?? "all"} recommendations={model.recommendations} initialService={service ?? "all"} /> : <StatePanel state="empty" message="No recommendations were returned." />}</div>;
}

function OverviewContent({ model }: { model: DashboardSectionModel }) {
  const router = useRouter();
  const inventoryRoutes: Record<string, string> = { Users: "users", Groups: "groups", Applications: "applications", "Entra devices": "devices", "Intune devices": "intune-overview" };
  return <div className="space-y-6"><Metrics model={model} /><div className="overview-signal-grid">{model.charts.bar && <InteractiveBarChart title="Tenant inventory" description="Select an inventory area to open its records" data={model.charts.bar.data} onSelect={(name) => router.push(`/dashboard/${inventoryRoutes[name] ?? "overview"}`)} />}{model.charts.donut && <InteractiveBarChart title="Identity composition" description="Open member or guest identities" data={model.charts.donut.data} onSelect={(name) => router.push(name === "Guests" ? "/dashboard/guest-users" : "/dashboard/users")} />}</div></div>;
}

function ExecutiveContent({ model }: { model: DashboardSectionModel }) {
  const router = useRouter();
  return <div className="space-y-7"><Metrics model={model} /><div className="grid gap-5 xl:grid-cols-2">{model.charts.donut && <InteractiveBarChart title="Priority risk distribution" description="Select a severity to open Critical Findings" data={model.charts.donut.data} onSelect={(severity) => router.push(`/dashboard/critical-findings?severity=${encodeURIComponent(severity)}`)} />}{model.charts.bar && <InteractiveBarChart title="Improvement opportunities by service" description="Select a service to open Recommendations" data={model.charts.bar.data} onSelect={(service) => router.push(`/dashboard/recommendations?service=${encodeURIComponent(service)}`)} />}</div>{model.charts.line ? <DashboardCharts charts={{ line: model.charts.line }} /> : <div className="surface-panel p-5 text-sm text-slate-500">Historical comparison will become available after multiple Microsoft Secure Score assessments.</div>}<Table model={model} title="Top risks and recommended next actions" /></div>;
}

export function SectionContent({ model, onRecheck }: { model: DashboardSectionModel; onRecheck?: () => void }) {
  if (model.state === "permission" && model.permissionRequirement) return <MissingPermissionPanel requirement={model.permissionRequirement} onRecheck={onRecheck} />;
  if (model.state !== "ready") return <StatePanel state={model.state} message={model.message} />;
  const activity = ["audit-logs", "recent-activity", "notifications"].includes(model.section);
  const security = ["secure-score", "executive-summary"].includes(model.section);
  const overview = model.section === "overview";
  const policy = ["conditional-access", "authentication-strengths", "named-locations", "access-reviews", "entitlement-management", "device-configuration", "compliance-policies", "security-baselines", "scripts-remediations", "endpoint-security", "windows-updates", "update-rings", "enrollment"].includes(model.section);
  const inventory = ["users", "guest-users", "devices", "applications", "service-principals", "app-registrations", "app-credentials", "licenses", "groups", "domains", "intune-applications"].includes(model.section);

  if (overview) return <OverviewContent model={model} />;
  if (activity) return <GenericModuleContent model={model} title="Activity timeline" />;
  if (model.section === "compliance-report") return <div className="space-y-7"><Metrics model={model} />{model.compliance && <ComplianceWorkspace data={model.compliance} model={model} />}</div>;
  if (model.section === "users" || model.section === "guest-users") return <UsersContent model={model} />;
  if (model.section === "licenses") return <LicencesContent model={model} />;
  if (model.section === "critical-findings") return <FindingsContent model={model} />;
  if (model.section === "recommendations") return <RecommendationsContent model={model} />;
  if (model.section === "permission-center") return <PermissionCenter />;
  if (["user-management", "tenant-management", "invitation-history", "platform-audit"].includes(model.section)) return <PlatformWorkspace section={model.section} />;
  if (model.section === "executive-summary") return <ExecutiveContent model={model} />;
  if (security) return <GenericModuleContent model={model} title={model.section === "secure-score" ? "Scored controls" : model.section === "critical-findings" ? "Open control gaps" : "Priority actions"} />;
  if (policy) return <GenericModuleContent model={model} title="Policy inventory" />;
  if (inventory) return <GenericModuleContent model={model} title="Inventory" />;
  return <GenericModuleContent model={model} title="Details" />;
}
