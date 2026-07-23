import type { NextRequest } from "next/server";
import type { ChartDatum, ComplianceControl, ComplianceFramework, DashboardRow, DashboardSectionModel, FindingRecord, GraphFailure, LicenceInventoryRecord, RecommendationRecord } from "./types";
import { getCurrentUser, getOrganizations } from "./services/organization";
import { getGroups, getUsers } from "./services/identity";
import { getDomains, getSubscribedSkus } from "./services/governance";
import { getCompliancePolicies, getDeviceConfigurations, getDirectoryDevices, getManagedDevices } from "./services/devices";
import { getConditionalAccessPolicies } from "./services/access";
import { getDirectoryAudits } from "./services/activity";
import { getSecureScoreControls, getSecureScores } from "./services/security";
import { getAppRegistrations, getIntuneApplications, getServicePrincipals } from "./services/applications";
import { extractSafeLinks, plainTextFromHtml, recommendationSummary, safeExternalUrl } from "@/lib/compliance/content";
import { buildLicenceInventory, sumKnownLicenceUnits } from "@/lib/view-models/licences";
import { classifyFindingSeverity } from "@/lib/view-models/security";
import { calculateEvidenceCompleteness, calculateFrameworkReadiness } from "@/lib/view-models/frameworks";
import { getSectionBundle, permissionBundles } from "@/lib/permissions/catalog";
import { buildCloptyxFrameworks } from "@/lib/frameworks/catalog";
import { getMailboxUsage, getOneDriveUsage, getSharePointUsage, getTeamsUsage } from "./services/workloads";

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
const chartPalette = ["#0a4174", "#49769f", "#4e8ea2", "#6ea2b3", "#7bbde8"] as const;
const chartColor = (name: string) => {
  const hash = [...name].reduce((sum, character) => sum + character.charCodeAt(0), 0);
  return chartPalette[hash % chartPalette.length];
};
const chart = (name: string, value: unknown, color?: string): ChartDatum => ({
  name: name || "Unknown",
  value: typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0,
  color: color ?? chartColor(name || "Unknown"),
});
const finiteUnit = (value: unknown) => typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;

function failed(section: string, title: string, error: GraphFailure): DashboardSectionModel {
  const bundle = getSectionBundle(section); const permissions = bundle.permissions.filter((permission) => permission.currentlyUsed);
  return { section, title, description: "Live Microsoft Graph data", source: "Microsoft Graph", state: error.state, message: error.message, fetchedAt: now(), metrics: [], rows: [], charts: {}, permissionRequirement: error.state === "permission" ? { bundleId: bundle.id, bundleName: bundle.name, scopes: permissions.map((permission) => permission.name), feature: bundle.description, dataRead: permissions.map((permission) => permission.feature).join(", "), adminConsent: permissions.some((permission) => permission.adminConsent), requiredRole: [...new Set(permissions.map((permission) => permission.role))].join("; ") || "No additional role", requiredLicence: [...new Set(permissions.map((permission) => permission.licence))].join("; ") || "No additional licence" } : undefined };
}

function empty(section: string, title: string, description: string, fetchedAt: string): DashboardSectionModel {
  return { section, title, description, source: "Microsoft Graph", state: "empty", message: "Microsoft Graph returned no records for this tenant.", fetchedAt, metrics: [], rows: [], charts: {} };
}

function dedupeRows(rows: DashboardRow[]) {
  const seen = new Set<string>();
  return rows.filter((row) => !seen.has(row.id) && Boolean(seen.add(row.id)));
}

async function usersModel(request: NextRequest, guestsOnly = false): Promise<DashboardSectionModel> {
  const [result, skuResult] = await Promise.all([getUsers(request), getSubscribedSkus(request)]);
  const section = guestsOnly ? "guest-users" : "users";
  const title = guestsOnly ? "Guest Users" : "Users";
  if (!result.ok) return failed(section, title, result.error);
  const selected = result.data.items.filter((user) => guestsOnly ? user.userType === "Guest" : true);
  if (!selected.length) return empty(section, title, guestsOnly ? "External identities in Microsoft Entra ID." : "Microsoft Entra user inventory and current licence assignment.", result.fetchedAt);
  const enabled = selected.filter((user) => user.accountEnabled !== false).length;
  const licensed = selected.filter((user) => (user.assignedLicenses?.length ?? 0) > 0).length;
  const members = selected.filter((user) => user.userType !== "Guest").length;
  const guests = selected.filter((user) => user.userType === "Guest").length;
  const skuById = new Map(skuResult.ok ? skuResult.data.items.flatMap((sku) => sku.skuId ? [[sku.skuId.toLowerCase(), sku.skuPartNumber ?? sku.skuId] as const] : []) : []);
  const users = selected.map((user) => ({
    id: user.id,
    displayName: user.displayName ?? "Unnamed user",
    userPrincipalName: user.userPrincipalName ?? user.mail ?? "Unavailable",
    userType: user.userType ?? "Unknown",
    enabled: user.accountEnabled !== false,
    licensed: (user.assignedLicenses?.length ?? 0) > 0,
    assignedSkus: (user.assignedLicenses ?? []).flatMap((licence) => licence.skuId ? [skuById.get(licence.skuId.toLowerCase()) ?? licence.skuId] : []),
    department: user.department ?? null,
    jobTitle: user.jobTitle ?? null,
    createdDateTime: user.createdDateTime ?? null,
    lastSignInDateTime: null,
    adminRole: "Unavailable" as const,
  }));
  return {
    section, title, description: guestsOnly ? "External identities from Microsoft Entra ID." : "Microsoft Entra user inventory and current licence assignment.", source: "Microsoft Graph", state: "ready", fetchedAt: result.fetchedAt,
    metrics: [metric("total", "Total users", selected.length), metric("members", "Member users", members), metric("guests", "Guest users", guests), metric("enabled", "Enabled", enabled), metric("disabled", "Disabled", selected.length - enabled), metric("licensed", "Licensed", licensed), metric("unlicensed", "Unlicensed", selected.length - licensed), metric("multiple", "Multiple licences", selected.filter((user) => (user.assignedLicenses?.length ?? 0) > 1).length)],
    rows: selected.map((user) => ({ id: user.id, primary: user.displayName ?? "Unnamed user", secondary: user.mail ?? user.userPrincipalName ?? "No email reported", status: user.accountEnabled === false ? "Disabled" : (user.assignedLicenses?.length ?? 0) > 0 ? "Licensed" : "Unlicensed", timestamp: user.createdDateTime })),
    charts: { donut: { title: guestsOnly ? "Guest account status" : "User type distribution", data: guestsOnly ? [chart("Enabled", enabled, "#059669"), chart("Disabled", selected.length - enabled, "#dc2626")] : [chart("Members", members, "#0a4174"), chart("Guests", guests, "#4e8ea2")] }, bar: { title: "Account state", data: [chart("Enabled", enabled, "#059669"), chart("Disabled", selected.length - enabled, "#dc2626")] } },
    users,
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
  return { section, title, description: "Microsoft Entra directory audit events only.", source: "Microsoft Graph", state: "ready", fetchedAt: result.fetchedAt, metrics: [metric("events", "Loaded events", rows.length), metric("success", "Successful", success), metric("failed", "Other results", rows.length - success)], rows, charts: { bar: { title: "Activity by category", data: [...categoryCounts].slice(0, 8).map(([name, value]) => chart(name, value, "#0a4174")) } } };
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
  const currentScores = new Map((latest.controlScores ?? []).map((control) => [control.controlName, finiteUnit(control.score) ?? 0]));
  const opportunities = profiles.filter((profile) => (profile.maxScore ?? 0) > (currentScores.get(profile.id) ?? 0));
  const categoryMap = new Map<string, number>();
  opportunities.forEach((profile) => categoryMap.set(profile.category ?? "Other", (categoryMap.get(profile.category ?? "Other") ?? 0) + (profile.maxScore ?? 0)));
  const baseMetrics = [metric("current", "Current score", latest.currentScore ?? null), metric("maximum", "Maximum score", latest.maxScore ?? null), metric("percentage", "Percentage", percent === null ? null : `${percent}%`), metric("services", "Enabled services", latest.enabledServices?.length ?? null, latest.enabledServices?.join(", "))];
  if (section === "critical-findings" || section === "recommendations") {
    if (!profileResult.ok) return failed(section, section === "critical-findings" ? "Critical Findings" : "Recommendations", profileResult.error);
    const findings: FindingRecord[] = opportunities.flatMap((profile) => {
      const severity = classifyFindingSeverity(profile.maxScore ?? 0, currentScores.get(profile.id) ?? 0, profile.category ?? "", profile.threats ?? []);
      if (!severity) return [];
      const current = currentScores.get(profile.id) ?? 0;
      const maximum = profile.maxScore ?? 0;
      const remediation = recommendationSummary(profile.remediation, 500) || "Microsoft Graph did not return remediation guidance.";
      const threats = (profile.threats ?? []).map(plainTextFromHtml).filter(Boolean);
      return [{ id: profile.id, title: plainTextFromHtml(profile.title) || profile.id, severity, severitySource: "Cloptyx classification", category: plainTextFromHtml(profile.category) || "Uncategorized", service: plainTextFromHtml(profile.service) || "Microsoft 365", currentState: `${current} of ${maximum} Secure Score points achieved`, expectedState: remediation, evidence: `Microsoft Secure Score control profile ${profile.id}; collected ${scoreResult.fetchedAt}.`, confidence: latest.controlScores ? "High" : "Medium", scoreOpportunity: Math.max(0, maximum - current), businessImpact: threats.length ? `Related Microsoft threat areas: ${threats.join(", ")}.` : "Business impact requires administrator validation.", technicalImpact: plainTextFromHtml(profile.remediationImpact) || "Technical impact was not reported by Microsoft Graph.", recommendedAction: remediation, effort: profile.implementationCost ?? null, owner: null, dueDate: null, affectedResources: [], evidenceStatus: "Available", status: "Open", firstObserved: latest.createdDateTime ?? null }];
    });
    const recommendations: RecommendationRecord[] = opportunities.map((profile) => {
      const current = currentScores.get(profile.id) ?? 0;
      const opportunity = Math.max(0, (profile.maxScore ?? 0) - current);
      const remediation = recommendationSummary(profile.remediation, 500) || "Review this Microsoft Secure Score improvement action.";
      return { id: profile.id, title: plainTextFromHtml(profile.title) || profile.id, priority: opportunity >= 10 ? "P1" : opportunity >= 5 ? "P2" : "P3", relatedFinding: profile.id, service: plainTextFromHtml(profile.service) || "Microsoft 365", category: plainTextFromHtml(profile.category) || "Uncategorized", expectedBenefit: remediation, scoreOpportunity: opportunity, effort: profile.implementationCost ?? null, userImpact: profile.userImpact ?? null, licenceRequirement: "Not reported by Microsoft Graph", requiredRole: "Not reported by Microsoft Graph", implementationLocation: safeExternalUrl(profile.actionUrl) ?? null, validationMethod: "Refresh Microsoft Secure Score and verify that the control score changes.", rollbackConsideration: "Review the Microsoft workload policy change and restore the previous configuration if validation fails.", status: "Not started", relatedFrameworks: (profile.complianceInformation ?? []).flatMap((mapping) => mapping.certificationName ? [plainTextFromHtml(mapping.certificationName)] : []) };
    });
    if (section === "critical-findings") {
      const rows = findings.map((finding) => ({ id: finding.id, primary: finding.title, secondary: finding.currentState, status: finding.severity, category: finding.category }));
      const severityCounts = ["Critical", "High", "Significant"].map((severity) => chart(severity, findings.filter((item) => item.severity === severity).length));
      return { section, title: "Critical Findings", description: "Highest-risk open technical conditions classified by Cloptyx from Microsoft Secure Score impact and threat context.", source: "Microsoft Graph + Cloptyx", state: rows.length ? "ready" : "empty", message: rows.length ? undefined : "No Critical, High, or Significant findings were classified from the available controls.", fetchedAt: scoreResult.fetchedAt, metrics: [metric("critical", "Critical", findings.filter((item) => item.severity === "Critical").length), metric("high", "High", findings.filter((item) => item.severity === "High").length), metric("significant", "Significant", findings.filter((item) => item.severity === "Significant").length), metric("potential", "Score opportunity", findings.reduce((sum, item) => sum + item.scoreOpportunity, 0))], rows, charts: { donut: { title: "Finding severity", data: severityCounts }, bar: { title: "Findings by domain", data: [...new Set(findings.map((item) => item.category))].map((name) => chart(name, findings.filter((item) => item.category === name).length)) } }, findings };
    }
    const rows = recommendations.map((item) => ({ id: item.id, primary: item.title, secondary: item.expectedBenefit, status: item.priority, category: item.service }));
    return { section, title: "Recommendations", description: "Prioritized actions for improving Microsoft 365 security controls.", source: "Microsoft Graph + Cloptyx", state: rows.length ? "ready" : "empty", message: rows.length ? undefined : "No open Secure Score improvement actions were returned.", fetchedAt: scoreResult.fetchedAt, metrics: [metric("actions", "Open actions", recommendations.length), metric("quick", "Quick wins", recommendations.filter((item) => item.effort?.toLowerCase() === "low" && item.scoreOpportunity > 0).length), metric("p1", "P1 actions", recommendations.filter((item) => item.priority === "P1").length), metric("potential", "Potential points", recommendations.reduce((sum, item) => sum + item.scoreOpportunity, 0))], rows, charts: { bar: { title: "Recommendations by service", data: [...new Set(recommendations.map((item) => item.service))].map((name) => chart(name, recommendations.filter((item) => item.service === name).length)) }, donut: { title: "Recommendation priority", data: ["P1", "P2", "P3"].map((priority) => chart(priority, recommendations.filter((item) => item.priority === priority).length)) } }, recommendations };
  }
  return { section, title: "Secure Score", description: "Current Microsoft Secure Score and improvement potential. Historical trends appear after multiple snapshots are available.", source: "Microsoft Graph", state: "ready", fetchedAt: scoreResult.fetchedAt, metrics: baseMetrics, rows: (latest.controlScores ?? []).map((control, index) => ({ id: `${control.controlName ?? "control"}-${index}`, primary: control.controlName ?? "Security control", secondary: control.description ?? "Microsoft Secure Score control", status: typeof control.score === "number" ? `${control.score} pts` : "Score unavailable" })), charts: { line: scores.length >= 2 ? { title: "Score history", data: [...scores].reverse().flatMap((snapshot) => snapshot.createdDateTime && snapshot.maxScore ? [chart(new Date(snapshot.createdDateTime).toLocaleDateString(), Math.round(((snapshot.currentScore ?? 0) / snapshot.maxScore) * 100))] : []) } : undefined, bar: { title: "Improvement potential by category", data: [...categoryMap].map(([name, value]) => chart(name, value)) } } };
}

async function conditionalAccessModel(request: NextRequest): Promise<DashboardSectionModel> {
  const result = await getConditionalAccessPolicies(request);
  if (!result.ok) return failed("conditional-access", "Conditional Access", result.error);
  const policies = result.data.items;
  if (!policies.length) return empty("conditional-access", "Conditional Access", "Conditional Access policies for this tenant.", result.fetchedAt);
  const enabled = policies.filter((policy) => policy.state === "enabled").length;
  const reportOnly = policies.filter((policy) => policy.state === "enabledForReportingButNotEnforced").length;
  const requires = (control: string) => policies.filter((policy) => policy.grantControls?.builtInControls?.includes(control)).length;
  return { section: "conditional-access", title: "Conditional Access", description: "Microsoft Entra Conditional Access policy configuration only.", source: "Microsoft Graph", state: "ready", fetchedAt: result.fetchedAt, metrics: [metric("total", "Total policies", policies.length), metric("enabled", "Enabled", enabled), metric("disabled", "Disabled", policies.filter((policy) => policy.state === "disabled").length), metric("report", "Report-only", reportOnly), metric("mfa", "Require MFA", requires("mfa")), metric("device", "Require compliant device", requires("compliantDevice"))], rows: policies.map((policy) => ({ id: policy.id, primary: policy.displayName ?? "Unnamed policy", secondary: `${policy.conditions?.users?.includeUsers?.includes("All") ? "All users" : `${policy.conditions?.users?.includeUsers?.length ?? 0} user targets`} - ${policy.grantControls?.builtInControls?.join(", ") || "No grant control"} - Modified ${dateText(policy.modifiedDateTime)}`, status: policy.state ?? "unknown", timestamp: policy.modifiedDateTime })), charts: { donut: { title: "Policy state", data: [chart("Enabled", enabled, "#059669"), chart("Report-only", reportOnly, "#d97706"), chart("Disabled", policies.length - enabled - reportOnly, "#bdd8e9")] }, bar: { title: "Control coverage", data: [chart("MFA", requires("mfa")), chart("Compliant device", requires("compliantDevice")), chart("Block", requires("block"))] } } };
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
  return { section, title, description: overview ? "Microsoft Intune managed device posture." : managed.length ? "Microsoft Intune managed devices." : "Microsoft Entra registered devices; Intune data was unavailable.", source: "Microsoft Graph", state: "ready", fetchedAt: managedResult.ok ? managedResult.fetchedAt : directoryResult.ok ? directoryResult.fetchedAt : now(), metrics: [metric("managed", "Managed devices", managedResult.ok ? managed.length : null), metric("entra", "Entra devices", directoryResult.ok ? directory.length : null), metric("compliant", "Compliant", managedResult.ok ? compliant : null), metric("noncompliant", "Noncompliant", managedResult.ok ? noncompliant : null), metric("unknown", "Unknown compliance", managedResult.ok ? unknown : null), metric("encrypted", "Encrypted", managedResult.ok ? managed.filter((device) => device.isEncrypted).length : null)], rows, charts: { donut: managedResult.ok ? { title: "Device compliance", data: [chart("Compliant", compliant, "#059669"), chart("Noncompliant", noncompliant, "#dc2626"), chart("Unknown", unknown, "#bdd8e9")] } : undefined, bar: managedResult.ok ? { title: "Operating systems", data: [...osCounts].map(([name, value]) => chart(name, value)) } : undefined } };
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
  return { section, title, description: baselines ? "Intune configuration inventory available for security baseline assessment." : "Intune compliance policies and device configuration profiles.", source: "Microsoft Graph", state: "ready", fetchedAt: configurationResult.fetchedAt, metrics: [metric("configuration", "Configuration profiles", configs.length), metric("compliance", "Compliance policies", complianceResult.ok ? compliance.length : null), metric("total", "Total policies", all.length)], rows: all.map((item) => ({ id: `${item.kind}-${item.id}`, primary: item.displayName ?? "Unnamed policy", secondary: `${item.kind} - Modified ${dateText(item.lastModifiedDateTime)}`, status: item.kind, timestamp: item.lastModifiedDateTime })), charts: { donut: { title: "Policy types", data: [chart("Configuration", configs.length, "#0a4174"), chart("Compliance", compliance.length, "#49769f")] } } };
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
  return { section: "applications", title: "Applications", description: "Microsoft Entra enterprise applications and Microsoft Intune managed applications.", source: "Microsoft Graph", state: "ready", fetchedAt: enterpriseResult.fetchedAt, metrics: [metric("enterprise", "Enterprise apps", enterprise.length), metric("enabled", "Enabled enterprise apps", enterprise.filter((app) => app.accountEnabled !== false).length), metric("intune", "Intune apps", intuneResult.ok ? intune.length : null)], rows: [...enterprise.map((app) => ({ id: `enterprise-${app.id}`, primary: app.displayName ?? "Unnamed application", secondary: `${app.servicePrincipalType ?? "Service principal"} - App ID ${app.appId ?? "Unavailable"}`, status: app.accountEnabled === false ? "Disabled" : "Enabled", timestamp: app.createdDateTime })), ...intune.map((app) => ({ id: `intune-${app.id}`, primary: app.displayName ?? "Unnamed managed app", secondary: `${app.publisher ?? "Unknown publisher"} - Modified ${dateText(app.lastModifiedDateTime)}`, status: "Intune app", timestamp: app.lastModifiedDateTime }))], charts: { donut: { title: "Application source", data: [chart("Enterprise", enterprise.length, "#0a4174"), chart("Intune", intune.length, "#6ea2b3")] } } };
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
  if (!credentialsOnly) return { section, title, description: "Microsoft Entra application registrations and credential counts.", source: "Microsoft Graph", state: "ready", fetchedAt: result.fetchedAt, metrics: [metric("total", "App registrations", apps.length), metric("secrets", "Client secrets", apps.reduce((sum, app) => sum + (app.passwordCredentials?.length ?? 0), 0)), metric("certificates", "Certificates", apps.reduce((sum, app) => sum + (app.keyCredentials?.length ?? 0), 0))], rows: apps.map((app) => ({ id: app.id, primary: app.displayName ?? "Unnamed registration", secondary: `Application ID ${app.appId ?? "Unavailable"} - ${(app.passwordCredentials?.length ?? 0) + (app.keyCredentials?.length ?? 0)} credentials`, status: "Registered", timestamp: app.createdDateTime })), charts: { donut: { title: "Credential types", data: [chart("Secrets", apps.reduce((sum, app) => sum + (app.passwordCredentials?.length ?? 0), 0), "#0a4174"), chart("Certificates", apps.reduce((sum, app) => sum + (app.keyCredentials?.length ?? 0), 0), "#4e8ea2")] } } };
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
  const licences: LicenceInventoryRecord[] = buildLicenceInventory(skus);
  const sumKnown = (field: "purchased" | "consumed" | "available" | "suspended" | "warning") => sumKnownLicenceUnits(licences, field);
  const purchased = sumKnown("purchased");
  const consumed = sumKnown("consumed");
  const available = sumKnown("available");
  return { section: "licenses", title: "Licence Inventory", description: "Purchased capacity, allocation state, capability status, and included service plans returned by Microsoft Graph.", source: "Microsoft Graph", state: "ready", fetchedAt: result.fetchedAt, metrics: [metric("skus", "Subscribed SKUs", skus.length), metric("purchased", "Purchased units", purchased), metric("consumed", "Assigned units", consumed), metric("available", "Available units", available), metric("suspended", "Suspended units", sumKnown("suspended")), metric("warning", "Warning units", sumKnown("warning")), metric("full", "Fully utilized SKUs", licences.filter((item) => item.utilization !== null && item.utilization >= 100).length), metric("under", "Under 50% utilized", licences.filter((item) => item.utilization !== null && item.utilization < 50).length)], rows: licences.map((item) => ({ id: item.id, primary: item.productName, secondary: `${item.skuPartNumber} | ${item.consumed ?? "Unavailable"} assigned of ${item.purchased ?? "Unavailable"} purchased | ${item.servicePlans.length} service plans`, status: item.capabilityStatus ?? "Status unavailable", category: item.appliesTo ?? undefined })), charts: { bar: { title: "Assigned licences by SKU", data: licences.flatMap((item) => item.consumed === null ? [] : [chart(item.productName, item.consumed)]) }, donut: purchased !== null && consumed !== null && available !== null ? { title: "Overall licence allocation", data: [chart("Assigned", consumed, "#0a4174"), chart("Available", available, "#bdd8e9")] } : undefined }, licences };
}

async function groupsModel(request: NextRequest): Promise<DashboardSectionModel> {
  const result = await getGroups(request);
  if (!result.ok) return failed("groups", "Groups", result.error);
  const groups = result.data.items;
  if (!groups.length) return empty("groups", "Groups", "Microsoft Entra groups.", result.fetchedAt);
  const security = groups.filter((group) => group.securityEnabled).length;
  const microsoft365 = groups.filter((group) => group.groupTypes?.includes("Unified")).length;
  return { section: "groups", title: "Groups", description: "Microsoft Entra security, Microsoft 365, and mail-enabled groups.", source: "Microsoft Graph", state: "ready", fetchedAt: result.fetchedAt, metrics: [metric("total", "Total groups", groups.length), metric("security", "Security groups", security), metric("m365", "Microsoft 365 groups", microsoft365), metric("mail", "Mail-enabled", groups.filter((group) => group.mailEnabled).length)], rows: groups.map((group) => ({ id: group.id, primary: group.displayName ?? "Unnamed group", secondary: group.groupTypes?.join(", ") || (group.securityEnabled ? "Security group" : "Directory group"), status: group.groupTypes?.includes("Unified") ? "Microsoft 365" : group.securityEnabled ? "Security" : "Other", timestamp: group.createdDateTime })), charts: { donut: { title: "Group types", data: [chart("Security", security, "#0a4174"), chart("Microsoft 365", microsoft365, "#4e8ea2"), chart("Other", Math.max(0, groups.length - security - microsoft365), "#bdd8e9")] } } };
}

async function domainsModel(request: NextRequest): Promise<DashboardSectionModel> {
  const result = await getDomains(request);
  if (!result.ok) return failed("domains", "Domains", result.error);
  const domains = result.data.items;
  if (!domains.length) return empty("domains", "Domains", "Tenant domain inventory.", result.fetchedAt);
  return { section: "domains", title: "Domains", description: "Verified and configured Microsoft 365 tenant domains.", source: "Microsoft Graph", state: "ready", fetchedAt: result.fetchedAt, metrics: [metric("total", "Domains", domains.length), metric("verified", "Verified", domains.filter((domain) => domain.isVerified).length), metric("managed", "Managed authentication", domains.filter((domain) => domain.authenticationType === "Managed").length)], rows: domains.map((domain) => ({ id: domain.id, primary: domain.id, secondary: `${domain.authenticationType ?? "Unknown"} authentication`, status: domain.isDefault ? "Default" : domain.isVerified ? "Verified" : "Unverified" })), charts: { donut: { title: "Domain verification", data: [chart("Verified", domains.filter((domain) => domain.isVerified).length, "#059669"), chart("Unverified", domains.filter((domain) => !domain.isVerified).length, "#d97706")] } } };
}

function permissionCenterModel(): DashboardSectionModel {
  const permissions = permissionBundles.flatMap((bundle) => bundle.permissions);
  return { section: "permission-center", title: "Permissions and Data Access", description: "Delegated permission bundles used by interactive modules and the separate future boundary for scheduled assessments.", source: "Cloptyx", state: "ready", fetchedAt: now(), metrics: [metric("permissions", "Catalogued permissions", permissions.length), metric("bundles", "Permission bundles", permissionBundles.length), metric("mode", "Current mode", "Delegated interactive")], rows: [], charts: {} };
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
  return { section: "tenant-settings", title: "Tenant Settings", description: "Connected Microsoft 365 tenant identity and verified domains.", source: "Microsoft Graph", state: "ready", fetchedAt: organizationResult.fetchedAt, metrics: [metric("tenant", "Tenant", organization.displayName ?? "Unnamed tenant"), metric("tenantId", "Tenant ID", organization.id), metric("tenantType", "Tenant type", organization.tenantType ?? null), metric("primaryDomain", "Primary domain", domains.find((domain) => domain.isDefault)?.id ?? organization.verifiedDomains?.find((domain) => domain.isDefault)?.name ?? null), metric("domains", "Domains", domainResult.ok ? domains.length : null), metric("verified", "Verified domains", domainResult.ok ? domains.filter((domain) => domain.isVerified).length : null)], rows: [{ id: `user-${meResult.ok ? meResult.data.id : "unavailable"}`, primary: meResult.ok ? meResult.data.displayName ?? "Signed-in user" : "Signed-in user unavailable", secondary: meResult.ok ? meResult.data.mail ?? meResult.data.userPrincipalName ?? "No email" : meResult.error.message, status: "Current user" }, ...domains.map((domain) => ({ id: `domain-${domain.id}`, primary: domain.id, secondary: domain.authenticationType ?? "Managed", status: domain.isDefault ? "Default" : domain.isVerified ? "Verified" : "Unverified" }))], charts: { donut: domainResult.ok ? { title: "Domain verification", data: [chart("Verified", domains.filter((domain) => domain.isVerified).length, "#059669"), chart("Unverified", domains.filter((domain) => !domain.isVerified).length, "#d97706")] } : undefined } };
}

async function tenantOverviewModel(request: NextRequest): Promise<DashboardSectionModel> {
  const [org, users, groups, devices, policies, score, licences, applications, audit] = await Promise.all([
    tenantModel(request), usersModel(request), getGroups(request), devicesModel(request, true), conditionalAccessModel(request), secureScoreModel(request), licensesModel(request), applicationsModel(request), auditModel(request),
  ]);
  if (org.state !== "ready") return { ...org, section: "overview", title: "Tenant Overview" };
  const getValue = (model: DashboardSectionModel, id: string) => model.metrics.find((item) => item.id === id)?.value ?? null;
  const rows: DashboardRow[] = [
    { id: "tenant", primary: String(getValue(org, "tenant") ?? "Tenant unavailable"), secondary: `${getValue(org, "primaryDomain") ?? "Primary domain unavailable"} | ${getValue(org, "tenantType") ?? "Tenant type unavailable"}`, status: "Tenant identity" },
    { id: "access", primary: "Conditional Access", secondary: policies.state === "ready" ? `${getValue(policies, "enabled")} enabled of ${getValue(policies, "total")} policies` : policies.message ?? "Unavailable", status: policies.state === "ready" ? "Available" : "Unavailable" },
    { id: "sync", primary: "Last Microsoft Graph sync", secondary: org.fetchedAt, status: "Current collection", timestamp: org.fetchedAt },
    ...(audit.state === "ready" ? audit.rows.slice(0, 5) : [{ id: "audit-unavailable", primary: "Recent activity unavailable", secondary: audit.message ?? "Microsoft Graph did not return directory audit events.", status: "Unavailable" }]),
  ];
  return { section: "overview", title: "Tenant Overview", description: "Current Microsoft 365 tenant identity, inventory, workload availability, and recent operational changes.", source: "Microsoft Graph", state: "ready", fetchedAt: org.fetchedAt, metrics: [metric("tenant", "Tenant", getValue(org, "tenant")), metric("domain", "Primary domain", getValue(org, "primaryDomain")), metric("members", "Member users", users.state === "ready" ? getValue(users, "members") : null), metric("guests", "Guest users", users.state === "ready" ? getValue(users, "guests") : null), metric("groups", "Groups", groups.ok ? groups.data.count : null), metric("applications", "Enterprise apps", applications.state === "ready" ? getValue(applications, "enterprise") : null), metric("devices", "Entra devices", devices.state === "ready" ? getValue(devices, "entra") : null), metric("managed", "Intune managed", devices.state === "ready" ? getValue(devices, "managed") : null), metric("skus", "Subscribed SKUs", licences.state === "ready" ? getValue(licences, "skus") : null), metric("score", "Microsoft Secure Score", score.state === "ready" ? getValue(score, "percentage") : null)], rows, charts: { donut: users.charts.donut, bar: { title: "Tenant inventory", data: [chart("Users", users.state === "ready" ? getValue(users, "total") : null), chart("Groups", groups.ok ? groups.data.count : null), chart("Applications", applications.state === "ready" ? getValue(applications, "enterprise") : null), chart("Entra devices", devices.state === "ready" ? getValue(devices, "entra") : null), chart("Intune devices", devices.state === "ready" ? getValue(devices, "managed") : null)].filter((item) => item.value > 0) } } };
}

async function executiveSummaryModel(request: NextRequest): Promise<DashboardSectionModel> {
  const [score, findings, recommendations, devices, licences, access] = await Promise.all([secureScoreModel(request), secureScoreModel(request, "critical-findings"), secureScoreModel(request, "recommendations"), devicesModel(request, true), licensesModel(request), conditionalAccessModel(request)]);
  const getNumber = (model: DashboardSectionModel, id: string) => { const value = model.metrics.find((item) => item.id === id)?.value; if (typeof value === "number") return value; if (typeof value === "string") { const parsed = Number(value.replace("%", "")); return Number.isFinite(parsed) ? parsed : null; } return null; };
  const scorePercent = getNumber(score, "percentage");
  const managed = getNumber(devices, "managed");
  const compliant = getNumber(devices, "compliant");
  const deviceCoverage = managed && compliant !== null ? Math.round((compliant / managed) * 100) : null;
  const purchased = getNumber(licences, "purchased");
  const assigned = getNumber(licences, "consumed");
  const licenceUse = purchased && assigned !== null ? Math.round((assigned / purchased) * 100) : null;
  const enabledPolicies = getNumber(access, "enabled");
  const totalPolicies = getNumber(access, "total");
  const accessCoverage = totalPolicies && enabledPolicies !== null ? Math.round((enabledPolicies / totalPolicies) * 100) : null;
  const postureInputs = [scorePercent, deviceCoverage, accessCoverage].filter((value): value is number => value !== null);
  const posture = postureInputs.length ? Math.round(postureInputs.reduce((sum, value) => sum + value, 0) / postureInputs.length) : null;
  const rows: DashboardRow[] = [
    ...findings.rows.slice(0, 5).map((row) => ({ ...row, secondary: `Risk: ${row.secondary}` })),
    ...recommendations.rows.slice(0, 5).map((row) => ({ ...row, id: `action-${row.id}`, secondary: `Next action: ${row.secondary}` })),
  ];
  return { section: "executive-summary", title: "Executive Summary", description: "Management view of Microsoft 365 risk, readiness, improvement priorities, and data confidence.", source: "Microsoft Graph + Cloptyx", state: "ready", fetchedAt: score.fetchedAt, metrics: [metric("posture", "Cloptyx posture", posture === null ? null : `${posture}%`, "Calculated from available security, device, and access-control signals"), metric("secureScore", "Microsoft Secure Score", scorePercent === null ? null : `${scorePercent}%`), metric("risks", "Priority risks", findings.findings?.length ?? null), metric("actions", "Improvement actions", recommendations.recommendations?.length ?? null), metric("devices", "Device coverage", deviceCoverage === null ? null : `${deviceCoverage}%`), metric("licences", "Licence utilization", licenceUse === null ? null : `${licenceUse}%`), metric("confidence", "Data confidence", `${postureInputs.length} of 3 domains`)], rows, charts: { donut: findings.charts.donut, bar: recommendations.charts.bar, line: score.charts.line } };
}

const reportNumber = (row: Record<string, string>, key: string) => { const value = Number(row[key]); return Number.isFinite(value) ? value : null; };
const sumReport = (rows: Array<Record<string, string>>, key: string) => { const values = rows.map((row) => reportNumber(row, key)).filter((value): value is number => value !== null); return values.length ? values.reduce((sum, value) => sum + value, 0) : null; };
const inactiveSince = (value: string | undefined, days = 30) => { const date = value ? new Date(value) : null; return !date || Number.isNaN(date.getTime()) ? false : Date.now() - date.getTime() > days * 86_400_000; };

export async function getExchangeModel(request: NextRequest): Promise<DashboardSectionModel> {
  const result = await getMailboxUsage(request); if (!result.ok) return failed("exchange", "Exchange", result.error); if (!result.data.length) return empty("exchange", "Exchange", "Exchange Online mailbox usage for the last 30 days.", result.fetchedAt);
  const active = result.data.filter((row) => !inactiveSince(row["Last Activity Date"])).length; const storage = sumReport(result.data, "Storage Used (Byte)");
  return { section: "exchange", title: "Exchange", description: "Mailbox usage and activity from the Microsoft 365 usage reports. Mail flow, forwarding, mailbox types, DKIM, and detailed protection policy settings require Exchange Online PowerShell or Defender APIs.", source: "Microsoft Graph", state: "ready", fetchedAt: result.fetchedAt, metrics: [metric("mailboxes", "Reported mailboxes", result.data.length), metric("active", "Active in 30 days", active), metric("inactive", "Inactive in 30 days", result.data.length - active), metric("storage", "Storage used", storage === null ? null : `${(storage / 1_073_741_824).toFixed(1)} GB`), metric("archive", "Archive enabled", result.data.filter((row) => row["Has Archive"] === "True").length)], rows: result.data.map((row, index) => ({ id: row["User Principal Name"] || String(index), primary: row["User Principal Name"] || "Identity concealed by report settings", secondary: `${row["Storage Used (Byte)"] || "Storage unavailable"} bytes used | ${row["Item Count"] || "Item count unavailable"} items`, status: inactiveSince(row["Last Activity Date"]) ? "Inactive" : "Active", timestamp: row["Last Activity Date"] || undefined, category: "Mailbox usage" })), charts: { donut: { title: "Mailbox activity", data: [chart("Active", active), chart("Inactive", result.data.length - active)] } } };
}

export async function getSharePointModel(request: NextRequest): Promise<DashboardSectionModel> {
  const result = await getSharePointUsage(request); if (!result.ok) return failed("sharepoint", "SharePoint", result.error); if (!result.data.length) return empty("sharepoint", "SharePoint", "SharePoint site usage for the last 30 days.", result.fetchedAt);
  const active = result.data.filter((row) => !inactiveSince(row["Last Activity Date"])).length; const storage = sumReport(result.data, "Storage Used (Byte)");
  return { section: "sharepoint", title: "SharePoint", description: "Site usage, storage, owners, templates, and activity from Microsoft 365 usage reports. Tenant sharing policy details require additional SharePoint administration APIs.", source: "Microsoft Graph", state: "ready", fetchedAt: result.fetchedAt, metrics: [metric("sites", "Reported sites", result.data.length), metric("active", "Active in 30 days", active), metric("inactive", "Inactive in 30 days", result.data.length - active), metric("storage", "Storage used", storage === null ? null : `${(storage / 1_073_741_824).toFixed(1)} GB`), metric("owners", "Sites with owner", result.data.filter((row) => Boolean(row["Owner Principal Name"] || row["Owner Display Name"])).length)], rows: result.data.map((row, index) => ({ id: row["Site Id"] || String(index), primary: row["Site URL"] || "Site URL concealed by report settings", secondary: `${row["Root Web Template"] || "Template unavailable"} | Owner: ${row["Owner Display Name"] || "Unavailable"}`, status: inactiveSince(row["Last Activity Date"]) ? "Inactive" : "Active", timestamp: row["Last Activity Date"] || undefined, category: "SharePoint site" })), charts: { donut: { title: "Site activity", data: [chart("Active", active), chart("Inactive", result.data.length - active)] } } };
}

export async function getOneDriveModel(request: NextRequest): Promise<DashboardSectionModel> {
  const result = await getOneDriveUsage(request); if (!result.ok) return failed("onedrive", "OneDrive", result.error); if (!result.data.length) return empty("onedrive", "OneDrive", "OneDrive account usage for the last 30 days.", result.fetchedAt);
  const active = result.data.filter((row) => !inactiveSince(row["Last Activity Date"])).length; const storage = sumReport(result.data, "Storage Used (Byte)");
  return { section: "onedrive", title: "OneDrive", description: "OneDrive account activity, file counts, and storage from Microsoft 365 usage reports. File-level sharing and deleted-user ownership require separate investigation.", source: "Microsoft Graph", state: "ready", fetchedAt: result.fetchedAt, metrics: [metric("accounts", "Reported accounts", result.data.length), metric("active", "Active in 30 days", active), metric("inactive", "Inactive in 30 days", result.data.length - active), metric("storage", "Storage used", storage === null ? null : `${(storage / 1_073_741_824).toFixed(1)} GB`)], rows: result.data.map((row, index) => ({ id: row["Owner Principal Name"] || String(index), primary: row["Owner Principal Name"] || "Identity concealed by report settings", secondary: `${row["Storage Used (Byte)"] || "Storage unavailable"} bytes used | ${row["File Count"] || "File count unavailable"} files`, status: inactiveSince(row["Last Activity Date"]) ? "Inactive" : "Active", timestamp: row["Last Activity Date"] || undefined, category: "OneDrive account" })), charts: { donut: { title: "Account activity", data: [chart("Active", active), chart("Inactive", result.data.length - active)] } } };
}

export async function getTeamsModel(request: NextRequest): Promise<DashboardSectionModel> {
  const result = await getTeamsUsage(request); if (!result.ok) return failed("teams", "Teams", result.error); if (!result.data.length) return empty("teams", "Teams", "Microsoft Teams activity for the last 30 days.", result.fetchedAt);
  const active = result.data.filter((row) => !inactiveSince(row["Last Activity Date"])).length;
  return { section: "teams", title: "Teams", description: "Team activity returned by Microsoft 365 usage reports. Channel membership, guest settings, external access, and app policy detail require additional Graph permissions and endpoints.", source: "Microsoft Graph", state: "ready", fetchedAt: result.fetchedAt, metrics: [metric("teams", "Reported teams", result.data.length), metric("active", "Active in 30 days", active), metric("inactive", "Inactive in 30 days", result.data.length - active), metric("guests", "Guest members", sumReport(result.data, "Guest Count")), metric("channels", "Active channels", sumReport(result.data, "Active Channels"))], rows: result.data.map((row, index) => ({ id: row["Team Id"] || String(index), primary: row["Team Name"] || "Team name concealed by report settings", secondary: `${row["Active Users"] || "Active users unavailable"} active users | ${row["Guest Count"] || "Guest count unavailable"} guests`, status: inactiveSince(row["Last Activity Date"]) ? "Inactive" : "Active", timestamp: row["Last Activity Date"] || undefined, category: "Microsoft Team" })), charts: { donut: { title: "Team activity", data: [chart("Active", active), chart("Inactive", result.data.length - active)] } } };
}

export async function getExternalSharingModel(request: NextRequest): Promise<DashboardSectionModel> { const guests = await usersModel(request, true); return { ...guests, section: "external-sharing", title: "External Sharing", description: "Guest identity exposure from Microsoft Entra ID. SharePoint anonymous links, Teams external access, and cross-tenant policy details require additional workload-specific evidence.", rows: [...guests.rows, { id: "sharing-boundary", primary: "Workload sharing configuration", secondary: "API unavailable in the currently consented Cloptyx data sources.", status: "Additional permission required", category: "Integration boundary" }] }; }
export async function getDataProtectionModel(): Promise<DashboardSectionModel> { return { section: "data-protection", title: "Data Protection", description: "Sensitivity labels, publication policies, encryption, and auto-labeling are managed through Microsoft Purview.", source: "Cloptyx", state: "ready", fetchedAt: now(), metrics: [metric("purview", "Integration status", "Purview required")], rows: [{ id: "purview", primary: "Microsoft Purview Information Protection", secondary: "No supported tenant data source is currently connected. No label or protection values are inferred.", status: "Purview required", category: "Integration boundary" }], charts: {} }; }
export async function getRetentionDlpModel(): Promise<DashboardSectionModel> { return { section: "retention-dlp", title: "Retention and DLP", description: "Retention, DLP, records management, and eDiscovery require Microsoft Purview integration.", source: "Cloptyx", state: "ready", fetchedAt: now(), metrics: [metric("purview", "Integration status", "Purview required")], rows: [{ id: "purview", primary: "Retention and DLP policies", secondary: "Microsoft Graph does not expose the full Purview policy inventory used by this module. No policy counts are fabricated.", status: "Purview required", category: "Integration boundary" }], charts: {} }; }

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
    secureScore === null ? null : chart("Secure Score", secureScore, "#0a4174"),
    deviceCompliance === null ? null : chart("Device compliance", deviceCompliance, "#059669"),
    accessCoverage === null ? null : chart("CA policy enablement", accessCoverage, "#4e8ea2"),
    licensedCoverage === null ? null : chart("Licensed identities", licensedCoverage, "#49769f"),
  ].filter((item): item is ChartDatum => item !== null);
  const latestScore = scoresResult.ok ? scoresResult.data.items[0] : undefined;
  const tenantScores = new Map((latestScore?.controlScores ?? []).map((item) => [item.controlName, item.score ?? 0]));
  const frameworkMap = new Map<string, ComplianceFramework>();
  const technicalControls: ComplianceControl[] = [];
  const technicalControlIds = new Set<string>();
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
        const existing: ComplianceFramework = frameworkMap.get(id) ?? { id, name, version: "Microsoft mapping version not reported", description: "Technical readiness over explicitly mapped Secure Score controls.", source: "Microsoft Graph Secure Score control profile complianceInformation", availability: "partial", score: null, assessmentCoverage: null, evidenceCompleteness: null, controls: [], passed: 0, partial: 0, open: 0, availablePoints: 0, achievedPoints: 0 };
        const references = (mapping.certificationControls ?? []).flatMap((control) => control.name ? [{ name: plainTextFromHtml(control.name), url: safeExternalUrl(control.url) }] : []);
        existing.controls.push({ ...baseControl, id: `${id}-${profile.id}`, references });
        existing.availablePoints += maxScore;
        existing.achievedPoints += scoreValue;
        existing[controlStatus] += 1;
        frameworkMap.set(id, existing);
      });
    });
  }
  const microsoftFrameworks = [...frameworkMap.values()].map((framework) => { const result = calculateFrameworkReadiness(framework.controls.map((control) => control.status)); return { ...framework, score: result.technicalReadiness, assessmentCoverage: result.assessmentCoverage, evidenceCompleteness: calculateEvidenceCompleteness(framework.controls) }; });
  const cloptyxFrameworks = buildCloptyxFrameworks(technicalControls);
  const frameworks = [...microsoftFrameworks, ...cloptyxFrameworks.filter((candidate) => !microsoftFrameworks.some((framework) => framework.name.toLowerCase() === candidate.name.toLowerCase()))].sort((a, b) => {
    const priority = (name: string) => /gdpr/i.test(name) ? 0 : /iso.?27001/i.test(name) ? 1 : /hipaa/i.test(name) ? 2 : 3;
    return priority(a.name) - priority(b.name) || a.name.localeCompare(b.name);
  });
  frameworks.forEach((framework) => {
    if (framework.source.startsWith("Microsoft Graph")) {
      framework.version = "Microsoft mapping version not reported";
      framework.description = "Technical readiness calculated only from Microsoft Secure Score controls that include an explicit framework mapping.";
      framework.source = "Microsoft Graph Secure Score control profile complianceInformation";
      framework.availability = "partial";
    }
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
  const mappedControls = frameworkNamesByControl.size;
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
      donut: { title: "Live evidence availability", data: [chart("Available", available, "#059669"), chart("Unavailable", models.length - available, "#bdd8e9")] },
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
      sourceNote: "Microsoft mappings are identified as Microsoft Graph complianceInformation. Cloptyx supporting mappings are separately labelled and cite their publisher reference. Readiness calculations cover only mapped technical controls and are not certifications or Microsoft Purview Compliance Manager scores.",
    },
  };
}

function unsupported(section: string, title: string, message: string): DashboardSectionModel {
  return { section, title, description: "Cloptyx feature status", source: "Cloptyx", state: "planned", message, fetchedAt: now(), metrics: [], rows: [], charts: {} };
}

export async function loadDashboardSection(request: NextRequest, section: string): Promise<DashboardSectionModel> {
  switch (section) {
    case "overview": return tenantOverviewModel(request);
    case "executive-summary": return executiveSummaryModel(request);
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
    case "exchange": return getExchangeModel(request);
    case "sharepoint": return getSharePointModel(request);
    case "onedrive": return getOneDriveModel(request);
    case "teams": return getTeamsModel(request);
    case "external-sharing": return getExternalSharingModel(request);
    case "data-protection": return getDataProtectionModel();
    case "retention-dlp": return getRetentionDlpModel();
    case "reports": {
      const report = await executiveSummaryModel(request);
      return { ...report, section: "reports", title: "Reports", description: "Management reporting built from the currently available Microsoft Graph signals." };
    }
    case "automation": return unsupported(section, "Automation", "Remediation execution is not yet implemented. Live tenant changes are never simulated or fabricated.");
    case "customer-tenants": return unsupported(section, "Customer Tenants", "Multi-tenant portfolio management is planned. No tenant totals are calculated until a validated customer-tenant data source is connected.");
    case "permission-center": return permissionCenterModel();
    case "product-information": return { section, title: "Product Information", description: "Cloptyx platform information", source: "Cloptyx", state: "ready", fetchedAt: now(), metrics: [metric("product", "Product", "Cloptyx"), metric("authentication", "Authentication", "Microsoft Entra multitenant"), metric("data", "Tenant data", "Microsoft Graph")], rows: [{ id: "data-policy", primary: "Data integrity", secondary: "Cloptyx does not display sample tenant information as live Microsoft Graph data.", status: "Enforced" }], charts: {} };
    case "settings": return tenantModel(request);
    default: return unsupported(section, section.split("-").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" "), "This module is planned. Cloptyx will show live Microsoft Graph data only after its endpoint, permission, licensing, and data model are implemented.");
  }
}
