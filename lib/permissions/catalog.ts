export type PermissionMode = "delegated" | "application";
export type PermissionRisk = "Low" | "Medium" | "High";
export type PermissionBundleId = "core" | "identity" | "security" | "intune" | "applications" | "reports" | "sharepoint" | "teams" | "audit" | "purview" | "scheduled";

export type PermissionEntry = {
  name: string;
  mode: PermissionMode;
  feature: string;
  endpoint: string;
  adminConsent: boolean;
  licence: string;
  role: string;
  risk: PermissionRisk;
  optional: boolean;
  scheduled: boolean;
  currentlyUsed: boolean;
};

export type PermissionBundle = { id: PermissionBundleId; name: string; description: string; permissions: PermissionEntry[] };

const delegated = (name: string, feature: string, endpoint: string, options: Partial<PermissionEntry> = {}): PermissionEntry => ({ name, mode: "delegated", feature, endpoint, adminConsent: name !== "User.Read", licence: "Microsoft 365 service dependent", role: "Role appropriate to the requested data", risk: "Medium", optional: true, scheduled: false, currentlyUsed: true, ...options });

export const permissionBundles: PermissionBundle[] = [
  { id: "core", name: "Core identity", description: "Sign-in and basic organization identity.", permissions: [delegated("User.Read", "Signed-in profile", "/me", { adminConsent: false, risk: "Low", optional: false }), delegated("Organization.Read.All", "Tenant identity", "/organization", { optional: false })] },
  { id: "identity", name: "Identity inventory", description: "Users, groups, domains, registered devices, licences, and directory roles.", permissions: [delegated("User.Read.All", "Users and guests", "/users"), delegated("Group.Read.All", "Groups", "/groups"), delegated("Domain.Read.All", "Domains", "/domains"), delegated("Device.Read.All", "Registered devices", "/devices"), delegated("LicenseAssignment.Read.All", "Subscribed licence inventory", "/subscribedSkus"), delegated("RoleManagement.Read.Directory", "Directory roles", "/roleManagement/directory", { currentlyUsed: false })] },
  { id: "security", name: "Security assessment", description: "Secure Score, Conditional Access, authentication strengths, named locations, access reviews, and entitlement management.", permissions: [delegated("SecurityEvents.Read.All", "Microsoft Secure Score", "/security/secureScores", { licence: "Microsoft 365 security licensing may affect available controls", risk: "High" }), delegated("Policy.Read.All", "Conditional Access and authentication strengths", "/identity/conditionalAccess and /policies/authenticationStrengthPolicies", { licence: "Microsoft Entra ID P1 or P2 for Conditional Access" }), delegated("AccessReview.Read.All", "Access reviews", "/identityGovernance/accessReviews", { licence: "Microsoft Entra ID Governance", risk: "High" }), delegated("EntitlementManagement.Read.All", "Entitlement management", "/identityGovernance/entitlementManagement", { licence: "Microsoft Entra ID Governance", risk: "High" })] },
  { id: "intune", name: "Intune", description: "Managed devices, configuration, scripts, baselines, updates, enrollment, and application inventory.", permissions: [delegated("DeviceManagementManagedDevices.Read.All", "Managed devices and monitoring", "/deviceManagement/managedDevices and /deviceManagement/reports", { licence: "Microsoft Intune" }), delegated("DeviceManagementConfiguration.Read.All", "Device policies, scripts, security baselines, and updates", "/deviceManagement", { licence: "Microsoft Intune" }), delegated("DeviceManagementServiceConfig.Read.All", "Enrollment, Autopilot, and tenant-wide Intune configuration", "/deviceManagement/windowsAutopilotDeviceIdentities and /deviceManagement/deviceEnrollmentConfigurations", { licence: "Microsoft Intune" }), delegated("DeviceManagementApps.Read.All", "Managed applications", "/deviceAppManagement/mobileApps", { licence: "Microsoft Intune" })] },
  { id: "applications", name: "Applications", description: "Enterprise applications, registrations, owners, and credential metadata.", permissions: [delegated("Application.Read.All", "Applications and service principals", "/applications and /servicePrincipals", { risk: "High" })] },
  { id: "reports", name: "Collaboration and usage reports", description: "Aggregated Exchange, SharePoint, OneDrive, Teams, and Microsoft 365 usage reports.", permissions: [delegated("Reports.Read.All", "Microsoft 365 usage reports", "/reports", { role: "Reports Reader or another supported Microsoft Entra reporting role", licence: "Workload service licence", risk: "High" })] },
  { id: "sharepoint", name: "SharePoint and OneDrive", description: "Tenant-wide site metadata only. File contents are not read.", permissions: [delegated("Sites.Read.All", "SharePoint site metadata", "/sites", { risk: "High", currentlyUsed: false })] },
  { id: "teams", name: "Teams", description: "Basic team and channel metadata without chats or message content.", permissions: [delegated("Team.ReadBasic.All", "Team metadata", "/teams", { currentlyUsed: false }), delegated("Channel.ReadBasic.All", "Channel metadata", "/teams/{id}/channels", { currentlyUsed: false })] },
  { id: "audit", name: "Audit and activity", description: "Microsoft Entra directory audit events.", permissions: [delegated("AuditLog.Read.All", "Entra directory audits", "/auditLogs/directoryAudits", { role: "Reports Reader, Security Reader, or another supported role", risk: "High" })] },
  { id: "purview", name: "Compliance and Purview", description: "Purview features remain a separate integration boundary.", permissions: [] },
  { id: "scheduled", name: "Scheduled assessment", description: "Future certificate-based application access. User refresh tokens are never used for background assessment.", permissions: [] },
];

export const initialLoginScopes = ["openid", "profile", "email", "offline_access", ...permissionBundles.find((bundle) => bundle.id === "core")!.permissions.map((permission) => permission.name)];

export const consentVersion = 3;
export const fullConsentScopes = Array.from(new Set([
  "openid", "profile", "email", "offline_access",
  ...permissionBundles.flatMap((bundle) => bundle.permissions.filter((permission) => permission.mode === "delegated").map((permission) => permission.name)),
  "Directory.Read.All", "IdentityRiskEvent.Read.All", "IdentityRiskyUser.Read.All",
  "UserAuthenticationMethod.Read.All", "Policy.Read.All", "Policy.Read.ConditionalAccess",
  "DelegatedPermissionGrant.Read.All", "Reports.Read.All", "Sites.Read.All",
  "Team.ReadBasic.All", "Channel.ReadBasic.All", "InformationProtectionPolicy.Read",
  "RecordsManagement.Read.All", "eDiscovery.Read.All",
]));

const sectionBundle: Record<string, PermissionBundleId> = { overview: "core", "tenant-settings": "core", users: "identity", "guest-users": "identity", groups: "identity", domains: "identity", devices: "intune", "intune-overview": "intune", "intune-monitoring": "intune", "device-compliance": "intune", "device-configuration": "intune", "security-baselines": "intune", "scripts-remediations": "intune", "endpoint-security": "intune", "windows-updates": "intune", enrollment: "intune", "intune-applications": "intune", applications: "applications", "service-principals": "applications", "app-registrations": "applications", "app-credentials": "applications", "secure-score": "security", "critical-findings": "security", recommendations: "security", "compliance-report": "security", "conditional-access": "security", "authentication-strengths": "security", "named-locations": "security", "access-reviews": "security", "entitlement-management": "security", "audit-logs": "audit", "recent-activity": "audit", notifications: "audit", exchange: "reports", sharepoint: "reports", onedrive: "reports", teams: "reports", "external-sharing": "identity" };

export function getBundle(id: PermissionBundleId) { return permissionBundles.find((bundle) => bundle.id === id)!; }
export function getSectionBundle(section: string) { return getBundle(sectionBundle[section] ?? "core"); }
export function bundleScope(bundle: PermissionBundle) { return [...initialLoginScopes, ...bundle.permissions.filter((permission) => permission.mode === "delegated").map((permission) => permission.name)].join(" "); }
export function hasBundle(scopes: string[], bundle: PermissionBundle) { const granted = new Set(scopes.map((scope) => scope.toLowerCase())); return bundle.permissions.every((permission) => granted.has(permission.name.toLowerCase())); }
