import type { NextRequest } from "next/server";
import type { ChartDatum, ComplianceControl, ComplianceFramework, DashboardRow, DashboardSectionModel, GraphFailure } from "./types";
import { getCurrentUser, getOrganizations } from "./services/organization";
import { getGroups, getUsers } from "./services/identity";
import { getDomains, getSubscribedSkus } from "./services/governance";
import { getCompliancePolicies, getDeviceConfigurations, getDirectoryDevices, getManagedDevices } from "./services/devices";
import { getConditionalAccessPolicies } from "./services/access";
import { getDirectoryAudits } from "./services/activity";
import { getSecureScoreControls, getSecureScores } from "./services/security";
import { getAppRegistrations, getIntuneApplications, getServicePrincipals } from "./services/applications";
import { normalizeSecureScoreFinding } from "@/lib/findings/normalize";
import { extractSafeLinks, plainTextFromHtml, recommendationSummary, safeExternalUrl } from "@/lib/compliance/content";

const now = () => new Date().toISOString();
const dateText = (value?: string) => {
  if (!value) return "Unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unavailable" : date.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
};
const metric = (id: string, label: string, value: unknown, note?: string) => {
  const safeValue = typeof value === "number" && !Number.isFinite(value) ? null : typeof value === "string" || typeof value === "number" ? value : null;
  return { id, label, value: safeValue, note, state: safeValue === null ? "permission" as const : "ready" as const };
};
const chart = (name: string, value: unknown, color?: string): ChartDatum => ({ name: name || "Unknown", value: typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0, color });

function failed(section: string, title: string, error: GraphFailure): DashboardSectionModel {
  return { section, title, description: "Live Microsoft Graph data", source: "Microsoft Graph", state: error.state, message: error.message, fetchedAt: now(), metrics: [], rows: [], charts: {} };
}

function empty(section: string, title: string, description: string, fetchedAt: string): DashboardSectionModel {
  return { section, title, description, source: "Microsoft Graph", state: "empty", message: "Microsoft Graph returned no records for this tenant.", fetchedAt, metrics: [], rows: [], charts: {} };
}

function dedupeRows(rows: DashboardRow[]) {
  const seen = new Set<string>();
  return rows.filter((row) => !seen.has(row.id) && Boolean(seen.add(row.id)));
}

async function usersModel(request: NextRequest, guestsOnly = false): Promise<DashboardSectionModel> {
  const result = await getUsers(request);
  const section = guestsOnly ? "guest-users" : "users";
  const title = guestsOnly ? "Guest Users" : "Users and Licenses";
  if (!result.ok) return failed(section, title, result.error);
  const selected = result.data.items.filter((user) => guestsOnly ? user.userType === "Guest" : user.userType !== "Guest");
  if (!selected.length) return empty(section, title, guestsOnly ? "External identities in Microsoft Entra ID." : "Member identities and license assignment.", result.fetchedAt);
  const enabled = selected.filter((user) => user.accountEnabled !== false).length;
  const licensed = selected.filter((user) => (user.assignedLicenses?.length ?? 0) > 0).length;
  return {
    section, title, description: guestsOnly ? "External identities from Microsoft Entra ID." : "Member identities and current license assignment from Microsoft Entra ID.", source: "Microsoft Graph", state: "ready", fetchedAt: result.fetchedAt,
    metrics: [metric("total", "Total", selected.length), metric("enabled", "Enabled", enabled), metric("disabled", "Disabled", selected.length - enabled), metric("licensed", "Licensed", licensed), metric("unlicensed", "Unlicensed", selected.length - licensed)],
    rows: selected.map((user) => ({ id: user.id, primary: user.displayName ?? "Unnamed user", secondary: user.mail ?? user.userPrincipalName ?? "No email reported", status: user.accountEnabled === false ? "Disabled" : (user.assignedLicenses?.length ?? 0) > 0 ? "Licensed" : "Unlicensed", timestamp: user.createdDateTime })),
    charts: { donut: { title: guestsOnly ? "Guest account status" : "License distribution", data: [chart("Licensed", licensed, "#2563eb"), chart("Unlicensed", selected.length - licensed, "#94a3b8")] }, bar: { title: "Account status", data: [chart("Enabled", enabled, "#059669"), chart("Disabled", selected.length - enabled, "#dc2626")] } },
  };
}

async function auditModel(request: NextRequest, section = "audit-logs", title = "Audit Logs"): Promise<DashboardSectionModel> {
  const result = await getDirectoryAudits(request);
  if (!result.ok) return failed(section, title, result.error);
  if (!result.data.items.length) return empty(section, title, "Microsoft Entra directory audit activity.", result.fetchedAt);
  const rows = dedupeRows(result.data.items.map((event, index) => {
    const initiator = event.initiatedBy?.user?.displayName ?? event.initiatedBy?.user?.userPrincipalName ?? event.initiatedBy?.app?.displayName ?? "System";
    const target = event.targetResources?.[0];
    const stableId = event.id ?? event.correlationId ?? `${event.activityDateTime ?? "unknown"}-${event.activityDisplayName ?? "activity"}-${target?.id ?? initiator}-${index}`;
    return { id: stableId, primary: event.activityDisplayName ?? "Directory activity", secondary: `${initiator} - ${target?.displayName ?? target?.type ?? "No target"}`, status: event.result ?? "unknown", timestamp: event.activityDateTime, category: event.category, correlationId: event.correlationId };
  }));
  const success = rows.filter((row) => row.status.toLowerCase() === "success").length;
  const categoryCounts = new Map<string, number>();
  rows.forEach((row) => categoryCounts.set(row.category ?? "Other", (categoryCounts.get(row.category ?? "Other") ?? 0) + 1));
  return { section, title, description: "Microsoft Entra directory audit events only.", source: "Microsoft Graph", state: "ready", fetchedAt: result.fetchedAt, metrics: [metric("events", "Loaded events", rows.length), metric("success", "Successful", success), metric("failed", "Other results", rows.length - success)], rows, charts: { bar: { title: "Activity by category", data: [...categoryCounts].slice(0, 8).map(([name, value]) => chart(name, value, "#2563eb")) } } };
}

async function secureScoreModel(request: NextRequest, section = "secure-score"): Promise<DashboardSectionModel> {
  const [scoreResult, profileResult] = await Promise.all([
    getSecureScores(request),
    getSecureScoreControls(request),
  ]);
  if (!scoreResult.ok) return failed(section, section === "critical-findings" ? "Critical Findings" : section === "recommendations" ? "Recommendations" : "Secure Score", scoreResult.error);
  const scores = scoreResult.data.items;
  if (!scores.length) return empty(section, "Secure Score", "Microsoft Secure Score snapshots.", scoreResult.fetchedAt);
  const latest = scores[0];
  const percent = latest.maxScore ? Math.round(((latest.currentScore ?? 0) / latest.maxScore) * 100) : null;
  const profiles = profileResult.ok ? profileResult.data.items.filter((profile) => !profile.deprecated) : [];
  const scoredNames = new Set((latest.controlScores ?? []).filter((control) => (control.score ?? 0) > 0).map((control) => control.controlName));
  const opportunities = profiles.filter((profile) => !scoredNames.has(profile.id) && (profile.maxScore ?? 0) > 0);
  const categoryMap = new Map<string, number>();
  opportunities.forEach((profile) => categoryMap.set(profile.category ?? "Other", (categoryMap.get(profile.category ?? "Other") ?? 0) + (profile.maxScore ?? 0)));
  const baseMetrics = [metric("current", "Current score", latest.currentScore ?? null), metric("maximum", "Maximum score", latest.maxScore ?? null), metric("percentage", "Percentage", percent === null ? null : `${percent}%`), metric("services", "Enabled services", latest.enabledServices?.length ?? null, latest.enabledServices?.join(", "))];
  if (section === "critical-findings" || section === "recommendations") {
    if (!profileResult.ok) return failed(section, section === "critical-findings" ? "Critical Findings" : "Recommendations", profileResult.error);
    const findings = opportunities.map(normalizeSecureScoreFinding);
    const rows = findings.map((finding) => ({ id: finding.id, primary: finding.title, secondary: finding.recommendation ?? finding.description, status: `${finding.scoreImpact ?? 0} pts`, category: finding.category }));
    return { section, title: section === "critical-findings" ? "Critical Findings" : "Recommendations", description: section === "critical-findings" ? "Unmet Microsoft Secure Score controls, not audit events." : "Actionable Microsoft Secure Score improvement opportunities.", source: "Microsoft Graph", state: rows.length ? "ready" : "empty", message: rows.length ? undefined : "No unmet Secure Score controls were returned.", fetchedAt: scoreResult.fetchedAt, metrics: [metric("opportunities", "Improvement actions", rows.length), metric("potential", "Potential points", opportunities.reduce((sum, item) => sum + (item.maxScore ?? 0), 0)), ...baseMetrics.slice(0, 2)], rows, charts: { donut: { title: "Opportunities by category", data: [...categoryMap].map(([name, value]) => chart(name, value)) } } };
  }
  return { section, title: "Secure Score", description: "Current and historical Microsoft Secure Score data.", source: "Microsoft Graph", state: "ready", fetchedAt: scoreResult.fetchedAt, metrics: baseMetrics, rows: (latest.controlScores ?? []).map((control, index) => ({ id: `${control.controlName ?? "control"}-${index}`, primary: control.controlName ?? "Security control", secondary: control.description ?? "Microsoft Secure Score control", status: `${control.score ?? 0} pts` })), charts: { line: { title: "Score history", data: [...scores].reverse().map((score) => chart(score.createdDateTime ? new Date(score.createdDateTime).toLocaleDateString() : "Snapshot", score.maxScore ? Math.round(((score.currentScore ?? 0) / score.maxScore) * 100) : 0)) }, bar: { title: "Improvement potential by category", data: [...categoryMap].map(([name, value]) => chart(name, value)) } } };
}

async function conditionalAccessModel(request: NextRequest): Promise<DashboardSectionModel> {
  const result = await getConditionalAccessPolicies(request);
  if (!result.ok) return failed("conditional-access", "Conditional Access", result.error);
  const policies = result.data.items;
  if (!policies.length) return empty("conditional-access", "Conditional Access", "Conditional Access policies for this tenant.", result.fetchedAt);
  const enabled = policies.filter((policy) => policy.state === "enabled").length;
  const reportOnly = policies.filter((policy) => policy.state === "enabledForReportingButNotEnforced").length;
  const requires = (control: string) => policies.filter((policy) => policy.grantControls?.builtInControls?.includes(control)).length;
  return { section: "conditional-access", title: "Conditional Access", description: "Microsoft Entra Conditional Access policy configuration only.", source: "Microsoft Graph", state: "ready", fetchedAt: result.fetchedAt, metrics: [metric("total", "Total policies", policies.length), metric("enabled", "Enabled", enabled), metric("disabled", "Disabled", policies.filter((policy) => policy.state === "disabled").length), metric("report", "Report-only", reportOnly), metric("mfa", "Require MFA", requires("mfa")), metric("device", "Require compliant device", requires("compliantDevice"))], rows: policies.map((policy) => ({ id: policy.id, primary: policy.displayName ?? "Unnamed policy", secondary: `${policy.conditions?.users?.includeUsers?.includes("All") ? "All users" : `${policy.conditions?.users?.includeUsers?.length ?? 0} user targets`} - ${policy.grantControls?.builtInControls?.join(", ") || "No grant control"} - Modified ${dateText(policy.modifiedDateTime)}`, status: policy.state ?? "unknown", timestamp: policy.modifiedDateTime })), charts: { donut: { title: "Policy state", data: [chart("Enabled", enabled, "#059669"), chart("Report-only", reportOnly, "#d97706"), chart("Disabled", policies.length - enabled - reportOnly, "#94a3b8")] }, bar: { title: "Control coverage", data: [chart("MFA", requires("mfa")), chart("Compliant device", requires("compliantDevice")), chart("Block", requires("block"))] } } };
}

async function devicesModel(request: NextRequest, overview = false): Promise<DashboardSectionModel> {
  const [managedResult, directoryResult] = await Promise.all([
    getManagedDevices(request),
    getDirectoryDevices(request),
  ]);
  if (!managedResult.ok && overview) return failed("intune-overview", "Intune Overview", managedResult.error);
  if (!managedResult.ok && !directoryResult.ok) return failed("devices", "Devices", managedResult.error);
  const managed = managedResult.ok ? managedResult.data.items : [];
  const directory = directoryResult.ok ? directoryResult.data.items : [];
  const compliant = managed.filter((device) => device.complianceState === "compliant").length;
  const noncompliant = managed.filter((device) => device.complianceState === "noncompliant").length;
  const unknown = managed.length - compliant - noncompliant;
  const osCounts = new Map<string, number>();
  managed.forEach((device) => osCounts.set(device.operatingSystem ?? "Unknown", (osCounts.get(device.operatingSystem ?? "Unknown") ?? 0) + 1));
  const rows: DashboardRow[] = managed.length ? managed.map((device) => ({ id: device.id, primary: device.deviceName ?? "Unnamed device", secondary: `${device.userDisplayName ?? "No primary user"} - ${device.operatingSystem ?? "Unknown OS"} ${device.osVersion ?? ""} - ${device.managedDeviceOwnerType ?? "Unknown ownership"} - Last sync ${dateText(device.lastSyncDateTime)}`, status: device.complianceState ?? "unknown", timestamp: device.lastSyncDateTime })) : directory.map((device) => ({ id: device.id, primary: device.displayName ?? "Unnamed device", secondary: `${device.operatingSystem ?? "Unknown OS"} ${device.operatingSystemVersion ?? ""} - ${device.trustType ?? "Unknown join"} - Last sign-in ${dateText(device.approximateLastSignInDateTime)}`, status: device.accountEnabled === false ? "Disabled" : "Enabled", timestamp: device.approximateLastSignInDateTime }));
  const section = overview ? "intune-overview" : "devices";
  const title = overview ? "Intune Overview" : "Devices";
  if (!rows.length) return empty(section, title, overview ? "Microsoft Intune managed device posture." : "Entra and Intune device inventory.", managedResult.ok ? managedResult.fetchedAt : directoryResult.ok ? directoryResult.fetchedAt : now());
  return { section, title, description: overview ? "Microsoft Intune managed device posture." : managed.length ? "Microsoft Intune managed devices." : "Microsoft Entra registered devices; Intune data was unavailable.", source: "Microsoft Graph", state: "ready", fetchedAt: managedResult.ok ? managedResult.fetchedAt : directoryResult.ok ? directoryResult.fetchedAt : now(), metrics: [metric("managed", "Managed devices", managedResult.ok ? managed.length : null), metric("entra", "Entra devices", directoryResult.ok ? directory.length : null), metric("compliant", "Compliant", managedResult.ok ? compliant : null), metric("noncompliant", "Noncompliant", managedResult.ok ? noncompliant : null), metric("unknown", "Unknown compliance", managedResult.ok ? unknown : null), metric("encrypted", "Encrypted", managedResult.ok ? managed.filter((device) => device.isEncrypted).length : null)], rows, charts: { donut: managedResult.ok ? { title: "Device compliance", data: [chart("Compliant", compliant, "#059669"), chart("Noncompliant", noncompliant, "#dc2626"), chart("Unknown", unknown, "#94a3b8")] } : undefined, bar: managedResult.ok ? { title: "Operating systems", data: [...osCounts].map(([name, value]) => chart(name, value)) } : undefined } };
}

async function intunePoliciesModel(request: NextRequest, baselines = false): Promise<DashboardSectionModel> {
  const [configurationResult, complianceResult] = await Promise.all([
    getDeviceConfigurations(request),
    getCompliancePolicies(request),
  ]);
  if (!configurationResult.ok) return failed(baselines ? "security-baselines" : "compliance-policies", baselines ? "Security Baselines" : "Intune Policies", configurationResult.error);
  const compliance = complianceResult.ok ? complianceResult.data.items : [];
  const configs = configurationResult.data.items;
  const all = [...configs.map((item) => ({ ...item, kind: "Configuration" })), ...compliance.map((item) => ({ ...item, kind: "Compliance" }))];
  const section = baselines ? "security-baselines" : "compliance-policies";
  const title = baselines ? "Security Baselines" : "Intune Policies";
  if (!all.length) return empty(section, title, "Microsoft Intune policy inventory.", configurationResult.fetchedAt);
  return { section, title, description: baselines ? "Intune configuration inventory available for security baseline assessment." : "Intune compliance policies and device configuration profiles.", source: "Microsoft Graph", state: "ready", fetchedAt: configurationResult.fetchedAt, metrics: [metric("configuration", "Configuration profiles", configs.length), metric("compliance", "Compliance policies", complianceResult.ok ? compliance.length : null), metric("total", "Total policies", all.length)], rows: all.map((item) => ({ id: `${item.kind}-${item.id}`, primary: item.displayName ?? "Unnamed policy", secondary: `${item.kind} - Modified ${dateText(item.lastModifiedDateTime)}`, status: item.kind, timestamp: item.lastModifiedDateTime })), charts: { donut: { title: "Policy types", data: [chart("Configuration", configs.length, "#2563eb"), chart("Compliance", compliance.length, "#7c3aed")] } } };
}

async function applicationsModel(request: NextRequest): Promise<DashboardSectionModel> {
  const [enterpriseResult, intuneResult] = await Promise.all([
    getServicePrincipals(request),
    getIntuneApplications(request),
  ]);
  if (!enterpriseResult.ok) return failed("applications", "Applications", enterpriseResult.error);
  const enterprise = enterpriseResult.data.items;
  const intune = intuneResult.ok ? intuneResult.data.items : [];
  if (!enterprise.length && !intune.length) return empty("applications", "Applications", "Enterprise and managed applications.", enterpriseResult.fetchedAt);
  return { section: "applications", title: "Applications", description: "Microsoft Entra enterprise applications and Microsoft Intune managed applications.", source: "Microsoft Graph", state: "ready", fetchedAt: enterpriseResult.fetchedAt, metrics: [metric("enterprise", "Enterprise apps", enterprise.length), metric("enabled", "Enabled enterprise apps", enterprise.filter((app) => app.accountEnabled !== false).length), metric("intune", "Intune apps", intuneResult.ok ? intune.length : null)], rows: [...enterprise.map((app) => ({ id: `enterprise-${app.id}`, primary: app.displayName ?? "Unnamed application", secondary: `${app.servicePrincipalType ?? "Service principal"} - App ID ${app.appId ?? "Unavailable"}`, status: app.accountEnabled === false ? "Disabled" : "Enabled", timestamp: app.createdDateTime })), ...intune.map((app) => ({ id: `intune-${app.id}`, primary: app.displayName ?? "Unnamed managed app", secondary: `${app.publisher ?? "Unknown publisher"} - Modified ${dateText(app.lastModifiedDateTime)}`, status: "Intune app", timestamp: app.lastModifiedDateTime }))], charts: { donut: { title: "Application source", data: [chart("Enterprise", enterprise.length, "#2563eb"), chart("Intune", intune.length, "#06b6d4")] } } };
}

async function intuneApplicationsModel(request: NextRequest): Promise<DashboardSectionModel> {
  const result = await getIntuneApplications(request);
  if (!result.ok) return failed("intune-applications", "Intune Applications", result.error);
  const apps = result.data.items;
  if (!apps.length) return empty("intune-applications", "Intune Applications", "Applications managed through Microsoft Intune.", result.fetchedAt);
  const typeCounts = new Map<string, number>();
  apps.forEach((app) => {
    const type = app["@odata.type"]?.split(".").pop()?.replace("App", " app") ?? "Application";
    typeCounts.set(type, (typeCounts.get(type) ?? 0) + 1);
  });
  return { section: "intune-applications", title: "Intune Applications", description: "Applications managed through Microsoft Intune. Deployment status requires additional assignment-report endpoints.", source: "Microsoft Graph", state: "ready", fetchedAt: result.fetchedAt, metrics: [metric("total", "Managed applications", apps.length), metric("publishers", "Publishers", new Set(apps.map((app) => app.publisher).filter(Boolean)).size), metric("types", "Application types", typeCounts.size)], rows: apps.map((app) => ({ id: app.id, primary: app.displayName ?? "Unnamed application", secondary: `${app.publisher ?? "Unknown publisher"} - Modified ${dateText(app.lastModifiedDateTime)}`, status: app["@odata.type"]?.split(".").pop() ?? "Application", timestamp: app.lastModifiedDateTime })), charts: { donut: { title: "Application type distribution", data: [...typeCounts].map(([name, value]) => chart(name, value)) } } };
}

async function appRegistrationsModel(request: NextRequest, credentialsOnly = false): Promise<DashboardSectionModel> {
  const result = await getAppRegistrations(request);
  const section = credentialsOnly ? "app-credentials" : "app-registrations";
  const title = credentialsOnly ? "Application Credentials" : "App Registrations";
  if (!result.ok) return failed(section, title, result.error);
  const apps = result.data.items;
  if (!apps.length) return empty(section, title, "Microsoft Entra application registrations.", result.fetchedAt);
  if (!credentialsOnly) return { section, title, description: "Microsoft Entra application registrations and credential counts.", source: "Microsoft Graph", state: "ready", fetchedAt: result.fetchedAt, metrics: [metric("total", "App registrations", apps.length), metric("secrets", "Client secrets", apps.reduce((sum, app) => sum + (app.passwordCredentials?.length ?? 0), 0)), metric("certificates", "Certificates", apps.reduce((sum, app) => sum + (app.keyCredentials?.length ?? 0), 0))], rows: apps.map((app) => ({ id: app.id, primary: app.displayName ?? "Unnamed registration", secondary: `Application ID ${app.appId ?? "Unavailable"} - ${(app.passwordCredentials?.length ?? 0) + (app.keyCredentials?.length ?? 0)} credentials`, status: "Registered", timestamp: app.createdDateTime })), charts: { donut: { title: "Credential types", data: [chart("Secrets", apps.reduce((sum, app) => sum + (app.passwordCredentials?.length ?? 0), 0), "#2563eb"), chart("Certificates", apps.reduce((sum, app) => sum + (app.keyCredentials?.length ?? 0), 0), "#0891b2")] } } };
  const current = Date.now();
  const thirtyDays = current + 30 * 86_400_000;
  const credentials = apps.flatMap((app) => [
    ...(app.passwordCredentials ?? []).map((credential) => ({ ...credential, appId: app.id, appName: app.displayName, credentialType: "Secret" })),
    ...(app.keyCredentials ?? []).map((credential) => ({ ...credential, appId: app.id, appName: app.displayName, credentialType: "Certificate" })),
  ]);
  const expired = credentials.filter((credential) => credential.endDateTime && new Date(credential.endDateTime).getTime() < current).length;
  const expiring = credentials.filter((credential) => { const end = credential.endDateTime ? new Date(credential.endDateTime).getTime() : Number.POSITIVE_INFINITY; return end >= current && end <= thirtyDays; }).length;
  return { section, title, description: "Expiry posture for Microsoft Entra application secrets and certificates.", source: "Microsoft Graph", state: credentials.length ? "ready" : "empty", message: credentials.length ? undefined : "No application credentials were returned.", fetchedAt: result.fetchedAt, metrics: [metric("total", "Credentials", credentials.length), metric("expiring", "Expire within 30 days", expiring), metric("expired", "Expired", expired), metric("apps", "Applications", new Set(credentials.map((credential) => credential.appId)).size)], rows: credentials.map((credential, index) => ({ id: credential.keyId ?? `${credential.appId}-${credential.credentialType}-${credential.endDateTime ?? index}`, primary: credential.appName ?? "Unnamed application", secondary: `${credential.credentialType} - Expires ${dateText(credential.endDateTime)}`, status: credential.endDateTime && new Date(credential.endDateTime).getTime() < current ? "Expired" : credential.endDateTime && new Date(credential.endDateTime).getTime() <= thirtyDays ? "Expiring soon" : "Active", timestamp: credential.endDateTime, category: credential.credentialType })), charts: { donut: { title: "Credential expiry", data: [chart("Active", Math.max(0, credentials.length - expired - expiring), "#059669"), chart("Expiring soon", expiring, "#d97706"), chart("Expired", expired, "#dc2626")] } } };
}

async function licensesModel(request: NextRequest): Promise<DashboardSectionModel> {
  const result = await getSubscribedSkus(request);
  if (!result.ok) return failed("licenses", "Licenses", result.error);
  const skus = result.data.items;
  if (!skus.length) return empty("licenses", "Licenses", "Tenant subscription and license utilization.", result.fetchedAt);
  const enabled = skus.reduce((sum, sku) => sum + (sku.prepaidUnits?.enabled ?? 0), 0);
  const consumed = skus.reduce((sum, sku) => sum + (sku.consumedUnits ?? 0), 0);
  const available = Math.max(0, enabled - consumed);
  return { section: "licenses", title: "Licenses", description: "Available and consumed Microsoft 365 subscription units by SKU.", source: "Microsoft Graph", state: "ready", fetchedAt: result.fetchedAt, metrics: [metric("skus", "License SKUs", skus.length), metric("enabled", "Available units", enabled), metric("consumed", "Consumed units", consumed), metric("remaining", "Unassigned units", available), metric("utilization", "Utilization", enabled ? `${Math.round((consumed / enabled) * 100)}%` : "Unavailable")], rows: skus.map((sku) => ({ id: sku.id ?? sku.skuId ?? sku.skuPartNumber ?? "unknown-sku", primary: sku.skuPartNumber ?? "Unnamed SKU", secondary: `${sku.consumedUnits ?? 0} consumed of ${sku.prepaidUnits?.enabled ?? 0} enabled`, status: (sku.prepaidUnits?.enabled ?? 0) > 0 && (sku.consumedUnits ?? 0) >= (sku.prepaidUnits?.enabled ?? 0) ? "Fully allocated" : "Available" })), charts: { bar: { title: "Consumed units by SKU", data: skus.filter((sku) => (sku.consumedUnits ?? 0) > 0).sort((a, b) => (b.consumedUnits ?? 0) - (a.consumedUnits ?? 0)).slice(0, 10).map((sku) => chart(sku.skuPartNumber ?? "Unnamed SKU", sku.consumedUnits ?? 0)) }, donut: { title: "Overall license utilization", data: [chart("Consumed", consumed, "#2563eb"), chart("Available", available, "#94a3b8")] } } };
}

async function groupsModel(request: NextRequest): Promise<DashboardSectionModel> {
  const result = await getGroups(request);
  if (!result.ok) return failed("groups", "Groups", result.error);
  const groups = result.data.items;
  if (!groups.length) return empty("groups", "Groups", "Microsoft Entra groups.", result.fetchedAt);
  const security = groups.filter((group) => group.securityEnabled).length;
  const microsoft365 = groups.filter((group) => group.groupTypes?.includes("Unified")).length;
  return { section: "groups", title: "Groups", description: "Microsoft Entra security, Microsoft 365, and mail-enabled groups.", source: "Microsoft Graph", state: "ready", fetchedAt: result.fetchedAt, metrics: [metric("total", "Total groups", groups.length), metric("security", "Security groups", security), metric("m365", "Microsoft 365 groups", microsoft365), metric("mail", "Mail-enabled", groups.filter((group) => group.mailEnabled).length)], rows: groups.map((group) => ({ id: group.id, primary: group.displayName ?? "Unnamed group", secondary: group.groupTypes?.join(", ") || (group.securityEnabled ? "Security group" : "Directory group"), status: group.groupTypes?.includes("Unified") ? "Microsoft 365" : group.securityEnabled ? "Security" : "Other", timestamp: group.createdDateTime })), charts: { donut: { title: "Group types", data: [chart("Security", security, "#2563eb"), chart("Microsoft 365", microsoft365, "#0891b2"), chart("Other", Math.max(0, groups.length - security - microsoft365), "#94a3b8")] } } };
}

async function domainsModel(request: NextRequest): Promise<DashboardSectionModel> {
  const result = await getDomains(request);
  if (!result.ok) return failed("domains", "Domains", result.error);
  const domains = result.data.items;
  if (!domains.length) return empty("domains", "Domains", "Tenant domain inventory.", result.fetchedAt);
  return { section: "domains", title: "Domains", description: "Verified and configured Microsoft 365 tenant domains.", source: "Microsoft Graph", state: "ready", fetchedAt: result.fetchedAt, metrics: [metric("total", "Domains", domains.length), metric("verified", "Verified", domains.filter((domain) => domain.isVerified).length), metric("managed", "Managed authentication", domains.filter((domain) => domain.authenticationType === "Managed").length)], rows: domains.map((domain) => ({ id: domain.id, primary: domain.id, secondary: `${domain.authenticationType ?? "Unknown"} authentication`, status: domain.isDefault ? "Default" : domain.isVerified ? "Verified" : "Unverified" })), charts: { donut: { title: "Domain verification", data: [chart("Verified", domains.filter((domain) => domain.isVerified).length, "#059669"), chart("Unverified", domains.filter((domain) => !domain.isVerified).length, "#d97706")] } } };
}

function permissionCenterModel(): DashboardSectionModel {
  const permissions = [
    ["User.Read.All", "Users and guest accounts"], ["Group.Read.All", "Groups"], ["Directory.Read.All", "Tenant directory inventory"], ["Device.Read.All", "Registered devices"], ["Domain.Read.All", "Domains"], ["Application.Read.All", "Applications and credentials"], ["Policy.Read.All", "Conditional Access"], ["AuditLog.Read.All", "Audit and sign-in activity"], ["SecurityEvents.Read.All", "Microsoft Secure Score"], ["DeviceManagementManagedDevices.Read.All", "Intune devices"], ["DeviceManagementConfiguration.Read.All", "Intune policies"], ["DeviceManagementApps.Read.All", "Intune applications"],
  ];
  return { section: "permission-center", title: "Data Access", description: "Permissions Cloptyx requests to provide tenant-wide visibility. Actual availability is confirmed independently by each module.", source: "Cloptyx", state: "ready", fetchedAt: now(), metrics: [metric("permissions", "Configured permissions", permissions.length), metric("consent", "Consent type", "Administrator"), metric("authority", "Tenant model", "Multitenant")], rows: permissions.map(([permission, feature]) => ({ id: permission, primary: permission, secondary: feature, status: "Required" })), charts: {} };
}

async function tenantModel(request: NextRequest): Promise<DashboardSectionModel> {
  const [organizationResult, meResult, domainResult] = await Promise.all([
    getOrganizations(request),
    getCurrentUser(request),
    getDomains(request),
  ]);
  if (!organizationResult.ok) return failed("tenant-settings", "Tenant Settings", organizationResult.error);
  const organization = organizationResult.data.items[0];
  if (!organization) return empty("tenant-settings", "Tenant Settings", "Microsoft 365 organization identity.", organizationResult.fetchedAt);
  const domains = domainResult.ok ? domainResult.data.items : [];
  return { section: "tenant-settings", title: "Tenant Settings", description: "Connected Microsoft 365 tenant identity and verified domains.", source: "Microsoft Graph", state: "ready", fetchedAt: organizationResult.fetchedAt, metrics: [metric("tenant", "Tenant", organization.displayName ?? "Unnamed tenant"), metric("tenantId", "Tenant ID", organization.id), metric("domains", "Domains", domainResult.ok ? domains.length : null), metric("verified", "Verified domains", domainResult.ok ? domains.filter((domain) => domain.isVerified).length : null)], rows: [{ id: `user-${meResult.ok ? meResult.data.id : "unavailable"}`, primary: meResult.ok ? meResult.data.displayName ?? "Signed-in user" : "Signed-in user unavailable", secondary: meResult.ok ? meResult.data.mail ?? meResult.data.userPrincipalName ?? "No email" : meResult.error.message, status: "Current user" }, ...domains.map((domain) => ({ id: `domain-${domain.id}`, primary: domain.id, secondary: domain.authenticationType ?? "Managed", status: domain.isDefault ? "Default" : domain.isVerified ? "Verified" : "Unverified" }))], charts: { donut: domainResult.ok ? { title: "Domain verification", data: [chart("Verified", domains.filter((domain) => domain.isVerified).length, "#059669"), chart("Unverified", domains.filter((domain) => !domain.isVerified).length, "#d97706")] } : undefined } };
}

async function overviewModel(request: NextRequest, executive = false): Promise<DashboardSectionModel> {
  const [org, users, groups, devices, policies, score] = await Promise.all([
    tenantModel(request), usersModel(request), getGroups(request), devicesModel(request, true), conditionalAccessModel(request), secureScoreModel(request),
  ]);
  if (org.state !== "ready") return { ...org, section: executive ? "executive-summary" : "overview", title: executive ? "Executive Summary" : "Overview" };
  const getValue = (model: DashboardSectionModel, id: string) => model.metrics.find((item) => item.id === id)?.value ?? null;
  const title = executive ? "Executive Summary" : "Overview";
  const rows: DashboardRow[] = executive
    ? [
        { id: "risk-security", primary: "Security posture", secondary: score.state === "ready" ? `Current Secure Score is ${getValue(score, "percentage")}.` : score.message ?? "Secure Score unavailable.", status: score.state === "ready" ? "Review" : "Unavailable" },
        { id: "risk-devices", primary: "Device compliance", secondary: devices.state === "ready" ? `${getValue(devices, "noncompliant")} noncompliant devices require review.` : devices.message ?? "Device posture unavailable.", status: devices.state === "ready" ? "Review" : "Unavailable" },
        { id: "risk-access", primary: "Access controls", secondary: policies.state === "ready" ? `${getValue(policies, "enabled")} Conditional Access policies are enabled.` : policies.message ?? "Conditional Access unavailable.", status: policies.state === "ready" ? "Review" : "Unavailable" },
      ]
    : [
        { id: "tenant", primary: "Tenant identity", secondary: String(org.metrics.find((item) => item.id === "tenantId")?.value ?? "Unavailable"), status: "Live" },
        { id: "users", primary: "Identity inventory", secondary: users.state === "ready" ? `${getValue(users, "total")} member users` : users.message ?? "Unavailable", status: users.state === "ready" ? "Live" : "Unavailable" },
        { id: "devices", primary: "Device inventory", secondary: devices.state === "ready" ? `${getValue(devices, "managed")} Intune managed devices` : devices.message ?? "Unavailable", status: devices.state === "ready" ? "Live" : "Unavailable" },
      ];
  return { section: executive ? "executive-summary" : "overview", title, description: executive ? "Business-level posture based only on available live Microsoft Graph signals." : "Live Microsoft 365 tenant posture and inventory.", source: "Microsoft Graph", state: "ready", fetchedAt: org.fetchedAt, metrics: [metric("users", "Member users", users.state === "ready" ? getValue(users, "total") : null), metric("licensed", "Licensed users", users.state === "ready" ? getValue(users, "licensed") : null), metric("groups", "Groups", groups.ok ? groups.data.count : null), metric("managed", "Managed devices", devices.state === "ready" ? getValue(devices, "managed") : null), metric("compliant", "Compliant devices", devices.state === "ready" ? getValue(devices, "compliant") : null), metric("policies", "CA policies", policies.state === "ready" ? getValue(policies, "total") : null), metric("score", "Secure Score", score.state === "ready" ? getValue(score, "percentage") : null)], rows, charts: { donut: users.charts.donut, bar: devices.charts.donut ? { title: devices.charts.donut.title, data: devices.charts.donut.data } : undefined, line: score.charts.line } };
}

async function complianceReportModel(request: NextRequest): Promise<DashboardSectionModel> {
  const [score, users, devices, access, audit, scoresResult, controlsResult] = await Promise.all([
    secureScoreModel(request),
    usersModel(request),
    devicesModel(request, true),
    conditionalAccessModel(request),
    auditModel(request),
    getSecureScores(request),
    getSecureScoreControls(request),
  ]);
  const models = [score, users, devices, access, audit];
  const getValue = (model: DashboardSectionModel, id: string) => model.metrics.find((item) => item.id === id)?.value ?? null;
  const numberValue = (model: DashboardSectionModel, id: string) => {
    const value = getValue(model, id);
    if (typeof value === "number") return value;
    if (typeof value === "string") {
      const parsed = Number(value.replace("%", ""));
      return Number.isFinite(parsed) ? parsed : null;
    }
    return null;
  };
  const percentage = (numerator: number | null, denominator: number | null) => denominator && numerator !== null ? Math.round((numerator / denominator) * 100) : null;
  const secureScore = numberValue(score, "percentage");
  const managedDevices = numberValue(devices, "managed");
  const compliantDevices = numberValue(devices, "compliant");
  const totalUsers = numberValue(users, "total");
  const licensedUsers = numberValue(users, "licensed");
  const totalPolicies = numberValue(access, "total");
  const enabledPolicies = numberValue(access, "enabled");
  const deviceCompliance = percentage(compliantDevices, managedDevices);
  const licensedCoverage = percentage(licensedUsers, totalUsers);
  const accessCoverage = percentage(enabledPolicies, totalPolicies);
  const available = models.filter((model) => model.state === "ready").length;
  const status = (model: DashboardSectionModel) => model.state === "ready" ? "Live" : model.state === "permission" ? "Permission required" : model.state === "license" ? "License required" : model.state === "empty" ? "No data" : "Unavailable";
  const detail = (model: DashboardSectionModel, readyText: string) => model.state === "ready" ? readyText : model.message ?? "This signal is not available for the connected tenant.";
  const coverage = [
    secureScore === null ? null : chart("Secure Score", secureScore, "#2563eb"),
    deviceCompliance === null ? null : chart("Device compliance", deviceCompliance, "#059669"),
    accessCoverage === null ? null : chart("CA policy enablement", accessCoverage, "#0891b2"),
    licensedCoverage === null ? null : chart("Licensed identities", licensedCoverage, "#7c3aed"),
  ].filter((item): item is ChartDatum => item !== null);
  const latestScore = scoresResult.ok ? scoresResult.data.items[0] : undefined;
  const tenantScores = new Map((latestScore?.controlScores ?? []).map((item) => [item.controlName, item.score ?? 0]));
  const frameworkMap = new Map<string, ComplianceFramework>();
  const technicalControls: ComplianceControl[] = [];
  const technicalControlIds = new Set<string>();
  const mappedProfileIds = new Set<string>();
  if (controlsResult.ok) {
    controlsResult.data.items.filter((profile) => !profile.deprecated && (profile.maxScore ?? 0) > 0).forEach((profile) => {
      if (technicalControlIds.has(profile.id)) return;
      technicalControlIds.add(profile.id);
      const scoreValue = Math.min(profile.maxScore ?? 0, Math.max(0, tenantScores.get(profile.id) ?? 0));
      const maxScore = profile.maxScore ?? 0;
      const controlStatus: "passed" | "partial" | "open" = scoreValue >= maxScore ? "passed" : scoreValue > 0 ? "partial" : "open";
      const remainingPoints = Math.max(0, maxScore - scoreValue);
      const severity: ComplianceControl["severity"] = remainingPoints >= 10 ? "Critical" : remainingPoints >= 5 ? "High" : remainingPoints >= 2 ? "Medium" : remainingPoints > 0 ? "Low" : "Informational";
      const recommendation = plainTextFromHtml(profile.remediation);
      const threats = (profile.threats ?? []).map(plainTextFromHtml).filter(Boolean);
      const baseControl: ComplianceControl = {
        id: profile.id,
        title: plainTextFromHtml(profile.title) || profile.id,
        references: [],
        category: plainTextFromHtml(profile.category) || "Other",
        service: plainTextFromHtml(profile.service) || "Microsoft 365",
        status: controlStatus,
        score: scoreValue,
        maxScore,
        evidence: `${scoreValue} of ${maxScore} Microsoft Secure Score points achieved for ${profile.id}. This is technical evidence and does not prove regulatory compliance.`,
        recommendation: controlStatus === "passed" ? undefined : recommendationSummary(profile.remediation, 500),
        actionUrl: safeExternalUrl(profile.actionUrl),
        implementationCost: profile.implementationCost,
        userImpact: profile.userImpact,
        threats,
        frameworks: [],
        assessmentMethod: "Microsoft Secure Score",
        evidenceSource: "Microsoft Graph security/secureScores and security/secureScoreControlProfiles",
        evidenceTimestamp: scoresResult.ok ? scoresResult.fetchedAt : controlsResult.fetchedAt,
        confidence: latestScore ? "High" : "Low",
        severity,
        currentState: `${scoreValue} of ${maxScore} available Secure Score points achieved`,
        expectedState: controlStatus === "passed" ? "Available Secure Score points achieved" : recommendation || "Expected configuration is not described by Microsoft Graph.",
        objective: plainTextFromHtml(profile.remediationImpact) || undefined,
        businessImpact: threats.length ? `Reduces exposure to ${threats.join(", ")}.` : undefined,
        technicalImpact: plainTextFromHtml(profile.remediationImpact) || undefined,
        remediationStatus: controlStatus === "passed" ? "Completed" : "Not started",
        exceptionStatus: "None",
        recommendationLinks: extractSafeLinks(profile.remediation),
      };
      technicalControls.push(baseControl);
      (profile.complianceInformation ?? []).forEach((mapping) => {
        const name = plainTextFromHtml(mapping.certificationName).trim();
        if (!name) return;
        const id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
        const existing: ComplianceFramework = frameworkMap.get(id) ?? { id, name, version: "Microsoft mapping version not reported", description: "Technical readiness over explicitly mapped Secure Score controls.", source: "Microsoft Graph Secure Score control profile complianceInformation", availability: "partial", score: null, controls: [], passed: 0, partial: 0, open: 0, availablePoints: 0, achievedPoints: 0 };
        const references = (mapping.certificationControls ?? []).flatMap((control) => control.name ? [{ name: plainTextFromHtml(control.name), url: safeExternalUrl(control.url) }] : []);
        existing.controls.push({ ...baseControl, id: `${id}-${profile.id}`, references });
        mappedProfileIds.add(profile.id);
        existing.availablePoints += maxScore;
        existing.achievedPoints += scoreValue;
        existing[controlStatus] += 1;
        frameworkMap.set(id, existing);
      });
    });
  }
  const frameworks = [...frameworkMap.values()].map((framework) => ({ ...framework, score: framework.availablePoints > 0 ? Math.round((framework.achievedPoints / framework.availablePoints) * 100) : null })).sort((a, b) => {
    const priority = (name: string) => /gdpr/i.test(name) ? 0 : /iso.?27001/i.test(name) ? 1 : /hipaa/i.test(name) ? 2 : 3;
    return priority(a.name) - priority(b.name) || a.name.localeCompare(b.name);
  });
  frameworks.forEach((framework) => {
    framework.version = "Microsoft mapping version not reported";
    framework.description = "Technical readiness calculated only from Microsoft Secure Score controls that include an explicit framework mapping.";
    framework.source = "Microsoft Graph Secure Score control profile complianceInformation";
    framework.availability = "partial";
    framework.controls.forEach((control) => {
      control.frameworks = [framework.name];
    });
  });
  const frameworkNamesByControl = new Map<string, Set<string>>();
  frameworks.forEach((framework) => framework.controls.forEach((control) => {
    const profileId = control.id.slice(framework.id.length + 1);
    const names = frameworkNamesByControl.get(profileId) ?? new Set<string>();
    names.add(framework.name);
    frameworkNamesByControl.set(profileId, names);
  }));
  technicalControls.forEach((control) => {
    control.frameworks = [...(frameworkNamesByControl.get(control.id) ?? [])].sort();
  });
  const mappedControls = mappedProfileIds.size;
  technicalControls.sort((a, b) => (b.maxScore - b.score) - (a.maxScore - a.score) || a.title.localeCompare(b.title));
  const scoreHistory = scoresResult.ok ? [...scoresResult.data.items].reverse().flatMap((snapshot) => snapshot.maxScore && snapshot.createdDateTime ? [chart(new Date(snapshot.createdDateTime).toLocaleDateString(), Math.round(((snapshot.currentScore ?? 0) / snapshot.maxScore) * 100))] : []) : [];
  const categoryCounts = new Map<string, number>();
  const serviceCounts = new Map<string, number>();
  technicalControls.forEach((control) => {
    categoryCounts.set(control.category, (categoryCounts.get(control.category) ?? 0) + 1);
    serviceCounts.set(control.service, (serviceCounts.get(control.service) ?? 0) + 1);
  });
  const evidenceSources = [
    { id: "security", name: "Microsoft Secure Score", model: score, records: technicalControls.length, summary: score.state === "ready" ? `${technicalControls.length} technical controls available for continuous assessment.` : score.message ?? "Secure Score evidence unavailable." },
    { id: "identity", name: "Microsoft Entra identities", model: users, records: totalUsers, summary: users.state === "ready" ? `${totalUsers ?? 0} member identities and ${licensedUsers ?? 0} license assignments evaluated.` : users.message ?? "Identity evidence unavailable." },
    { id: "access", name: "Conditional Access", model: access, records: totalPolicies, summary: access.state === "ready" ? `${enabledPolicies ?? 0} of ${totalPolicies ?? 0} policies are enabled.` : access.message ?? "Access-control evidence unavailable." },
    { id: "devices", name: "Microsoft Intune", model: devices, records: managedDevices, summary: devices.state === "ready" ? `${compliantDevices ?? 0} of ${managedDevices ?? 0} managed devices are compliant.` : devices.message ?? "Device evidence unavailable." },
    { id: "audit", name: "Microsoft Entra audit", model: audit, records: numberValue(audit, "events"), summary: audit.state === "ready" ? `${numberValue(audit, "events") ?? 0} recent directory audit events loaded.` : audit.message ?? "Audit evidence unavailable." },
  ].map(({ id, name, model, records, summary }) => ({ id, name, state: model.state, records, summary }));

  return {
    section: "compliance-report",
    title: "Compliance Report",
    description: "Compliance readiness assembled from supported live Microsoft Graph signals, with Microsoft Purview Compliance Manager workflows identified separately.",
    source: "Microsoft Graph + Cloptyx",
    state: "ready",
    fetchedAt: models.find((model) => model.state === "ready")?.fetchedAt ?? now(),
    metrics: [
      metric("frameworks", "Mapped frameworks", frameworks.length, "Framework mappings returned by Microsoft Graph"),
      metric("secureScore", "Microsoft Secure Score", secureScore === null ? null : `${secureScore}%`, "Security posture signal, not a Purview compliance score"),
      metric("mapped", "Mapped security controls", mappedControls, "Distinct Secure Score controls with compliance mappings"),
      metric("recommendations", "Open recommendations", frameworks.reduce((sum, framework) => sum + framework.open + framework.partial, 0), "Framework-control mappings requiring improvement"),
    ],
    rows: [
      { id: "graph-security", primary: "Security posture", secondary: detail(score, `Microsoft Secure Score is ${secureScore ?? "unavailable"}%.`), status: status(score), category: "Live Graph evidence" },
      { id: "graph-identity", primary: "Identity and licensing", secondary: detail(users, `${licensedUsers ?? 0} of ${totalUsers ?? 0} member identities are licensed.`), status: status(users), category: "Live Graph evidence" },
      { id: "graph-access", primary: "Access controls", secondary: detail(access, `${enabledPolicies ?? 0} of ${totalPolicies ?? 0} Conditional Access policies are enabled.`), status: status(access), category: "Live Graph evidence" },
      { id: "graph-devices", primary: "Device compliance", secondary: detail(devices, `${compliantDevices ?? 0} of ${managedDevices ?? 0} managed devices are compliant.`), status: status(devices), category: "Live Graph evidence" },
      { id: "graph-audit", primary: "Audit evidence", secondary: detail(audit, `${numberValue(audit, "events") ?? 0} recent directory audit events are available.`), status: status(audit), category: "Live Graph evidence" },
    ],
    charts: {
      donut: { title: "Live evidence availability", data: [chart("Available", available, "#059669"), chart("Unavailable", models.length - available, "#94a3b8")] },
      bar: frameworks.length ? { title: "Framework readiness scores", data: frameworks.slice(0, 10).flatMap((framework) => framework.score === null ? [] : [chart(framework.name, framework.score)]) } : coverage.length ? { title: "Measured tenant coverage", data: coverage } : undefined,
    },
    compliance: {
      frameworks,
      technicalControls,
      mappedControls,
      scoreHistory,
      categories: [...categoryCounts].sort((a, b) => b[1] - a[1]).map(([name, value]) => chart(name, value)),
      services: [...serviceCounts].sort((a, b) => b[1] - a[1]).map(([name, value]) => chart(name, value)),
      evidenceSources,
      sourceNote: "Framework mappings, control scores, remediation guidance, and action links are returned by Microsoft Graph Secure Score. Scores shown here are Cloptyx readiness calculations over those mapped technical controls; they are not certifications or Microsoft Purview Compliance Manager scores.",
    },
  };
}

function unsupported(section: string, title: string, message: string): DashboardSectionModel {
  return { section, title, description: "Cloptyx feature status", source: "Cloptyx", state: "planned", message, fetchedAt: now(), metrics: [], rows: [], charts: {} };
}

export async function loadDashboardSection(request: NextRequest, section: string): Promise<DashboardSectionModel> {
  switch (section) {
    case "overview": return overviewModel(request);
    case "executive-summary": return overviewModel(request, true);
    case "recent-activity": return auditModel(request, "recent-activity", "Recent Activity");
    case "audit-logs": return auditModel(request);
    case "notifications": return auditModel(request, "notifications", "Notifications");
    case "secure-score": return secureScoreModel(request);
    case "compliance-report": return complianceReportModel(request);
    case "critical-findings": return secureScoreModel(request, "critical-findings");
    case "recommendations": return secureScoreModel(request, "recommendations");
    case "conditional-access": return conditionalAccessModel(request);
    case "intune-overview": return devicesModel(request, true);
    case "devices": return devicesModel(request);
    case "device-compliance": return { ...(await devicesModel(request, true)), section: "device-compliance", title: "Device Compliance", description: "Compliance state and operating-system distribution for Intune managed devices." };
    case "device-configuration": return { ...(await intunePoliciesModel(request)), section: "device-configuration", title: "Device Configuration" };
    case "compliance-policies": return intunePoliciesModel(request);
    case "security-baselines": return intunePoliciesModel(request, true);
    case "intune-applications": return intuneApplicationsModel(request);
    case "users": return usersModel(request);
    case "guest-users": return usersModel(request, true);
    case "applications": return applicationsModel(request);
    case "service-principals": return { ...(await applicationsModel(request)), section: "service-principals", title: "Service Principals", description: "Enterprise service principals and their current enabled state." };
    case "app-registrations": return appRegistrationsModel(request);
    case "app-credentials": return appRegistrationsModel(request, true);
    case "licenses": return licensesModel(request);
    case "groups": return groupsModel(request);
    case "domains": return domainsModel(request);
    case "tenant-settings": return tenantModel(request);
    case "reports": return overviewModel(request, true);
    case "automation": return unsupported(section, "Automation", "Remediation execution is not yet implemented. Live tenant changes are never simulated or fabricated.");
    case "customer-tenants": return unsupported(section, "Customer Tenants", "Multi-tenant portfolio management is planned. No tenant totals are calculated until a validated customer-tenant data source is connected.");
    case "permission-center": return permissionCenterModel();
    case "product-information": return { section, title: "Product Information", description: "Cloptyx platform information", source: "Cloptyx", state: "ready", fetchedAt: now(), metrics: [metric("product", "Product", "Cloptyx"), metric("authentication", "Authentication", "Microsoft Entra multitenant"), metric("data", "Tenant data", "Microsoft Graph")], rows: [{ id: "data-policy", primary: "Data integrity", secondary: "Cloptyx does not display sample tenant information as live Microsoft Graph data.", status: "Enforced" }], charts: {} };
    case "settings": return tenantModel(request);
    default: return unsupported(section, section.split("-").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" "), "This module is planned. Cloptyx will show live Microsoft Graph data only after its endpoint, permission, licensing, and data model are implemented.");
  }
}
