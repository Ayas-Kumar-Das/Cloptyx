import type { DashboardRow, DashboardSectionModel } from "../graph/types";
import type { IdentitySecurityObject } from "../graph/services/identity-security";

const text = (value: unknown, fallback = "Not reported") => typeof value === "string" && value.trim() ? value : fallback;
const object = (value: unknown): Record<string, unknown> => value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
const label = (value: unknown) => text(value).replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (character) => character.toUpperCase());
const flag = (value: unknown) => value === true ? "Yes" : value === false ? "No" : "Not reported";

export const identitySections = {
  "privileged-roles": { title: "Privileged Roles", description: "Active Microsoft Entra directory role assignments, principals, and scopes. Eligible PIM assignments are not included.", endpoint: "/roleManagement/directory/roleAssignments", resource: "unifiedroleassignment" },
  "authentication-methods": { title: "Authentication Methods", description: "Registered authentication methods for enabled users, as reported by Microsoft Entra. Registration does not imply policy enforcement.", endpoint: "/reports/authenticationMethods/userRegistrationDetails", resource: "userregistrationdetails" },
  "mfa-registration": { title: "MFA Registration", description: "MFA registration, capability, passwordless readiness, and self-service password reset for enabled users.", endpoint: "/reports/authenticationMethods/userRegistrationDetails", resource: "userregistrationdetails" },
  "identity-risk": { title: "Identity Risk", description: "Microsoft Entra ID Protection risky users and their current risk state. Requires Entra ID P2 and a supported security role.", endpoint: "/identityProtection/riskyUsers", resource: "riskyuser" },
  "risky-events": { title: "Risky Events", description: "Microsoft Entra ID Protection risk detections, affected identities, detection types, and locations. Requires Entra ID P2 and a supported security role.", endpoint: "/identityProtection/riskDetections", resource: "riskdetection" },
  "sign-in-activity": { title: "Sign-in Activity", description: "Microsoft Entra sign-in events from the last seven days, subject to tenant log retention and reporting access.", endpoint: "/auditLogs/signIns", resource: "signin" },
} as const;

export type IdentitySection = keyof typeof identitySections;

export function buildIdentitySecurityModel(section: IdentitySection, items: IdentitySecurityObject[], fetchedAt: string): DashboardSectionModel {
  const definition = identitySections[section];
  const rows: DashboardRow[] = items.map((item) => {
    let primary = text(item.userDisplayName, text(item.userPrincipalName, item.id));
    let secondary = text(item.userPrincipalName);
    let status = "Not reported";
    let category: string | undefined;
    let timestamp: string | undefined;
    let properties: Record<string, unknown> = {};
    if (section === "privileged-roles") {
      const principal = object(item.principal);
      const role = object(item.roleDefinition);
      primary = text(principal.displayName, text(principal.userPrincipalName, text(item.principalId)));
      secondary = `${text(role.displayName, text(item.roleDefinitionId))} | Scope ${text(item.directoryScopeId, text(item.appScopeId))}`;
      status = "Assigned";
      category = text(role.displayName, "Directory role");
      properties = { "Principal ID": item.principalId, "Principal name": principal.displayName, "User principal name": principal.userPrincipalName, "Principal type": principal["@odata.type"], "Role name": role.displayName, "Role definition ID": item.roleDefinitionId, "Directory scope": item.directoryScopeId, "Application scope": item.appScopeId, "Built-in role": flag(role.isBuiltIn), "Role description": role.description };
    } else if (section === "authentication-methods" || section === "mfa-registration") {
      const methods = Array.isArray(item.methodsRegistered) ? item.methodsRegistered.map(label) : [];
      status = item.isMfaRegistered === true ? "MFA registered" : item.isMfaRegistered === false ? "Not registered" : "Not reported";
      secondary = `${text(item.userPrincipalName)} | ${methods.length ? methods.join(", ") : "No methods reported"}`;
      category = text(item.userType, "User");
      timestamp = typeof item.lastUpdatedDateTime === "string" ? item.lastUpdatedDateTime : undefined;
      properties = { "User principal name": item.userPrincipalName, "Registered methods": methods, "MFA registered": flag(item.isMfaRegistered), "MFA capable": flag(item.isMfaCapable), "Passwordless capable": flag(item.isPasswordlessCapable), "SSPR enabled": flag(item.isSsprEnabled), "SSPR registered": flag(item.isSsprRegistered), "SSPR capable": flag(item.isSsprCapable), "Administrator": flag(item.isAdmin), "Preferred secondary method": item.userPreferredMethodForSecondaryAuthentication, "System preferred methods": item.systemPreferredAuthenticationMethods, "Last updated": timestamp };
    } else if (section === "sign-in-activity") {
      const outcome = object(item.status);
      status = typeof outcome.errorCode === "number" ? outcome.errorCode === 0 ? "Success" : "Failure" : "Not reported";
      secondary = `${text(item.appDisplayName)} | ${text(item.userPrincipalName)} | ${text(item.ipAddress)}`;
      category = text(item.appDisplayName, "Sign-in");
      timestamp = typeof item.createdDateTime === "string" ? item.createdDateTime : undefined;
      properties = { "User principal name": item.userPrincipalName, "Application": item.appDisplayName, "Application ID": item.appId, "IP address": item.ipAddress, Location: item.location, Device: item.deviceDetail, "Error code": outcome.errorCode, "Failure reason": outcome.failureReason, "Additional details": outcome.additionalDetails, "Conditional Access": item.conditionalAccessStatus, "Authentication requirement": item.authenticationRequirement, "Client application": item.clientAppUsed, "Interactive sign-in": flag(item.isInteractive), "Risk level": item.riskLevelDuringSignIn, "Risk state": item.riskState, "Correlation ID": item.correlationId };
    } else {
      status = label(item.riskState);
      category = label(item.riskLevel);
      timestamp = typeof (item.detectedDateTime ?? item.riskLastUpdatedDateTime) === "string" ? String(item.detectedDateTime ?? item.riskLastUpdatedDateTime) : undefined;
      secondary = `${text(item.userPrincipalName)} | ${category} risk${section === "risky-events" ? ` | ${label(item.riskEventType)}` : ""}`;
      properties = { "User principal name": item.userPrincipalName, "User ID": item.userId ?? item.id, "Risk level": item.riskLevel, "Risk state": item.riskState, "Risk detail": item.riskDetail, "Detection type": item.riskEventType, "Detection timing": item.detectionTimingType, "Detection source": item.source, "Activity": item.activity, "Activity time": item.activityDateTime, "Detected at": item.detectedDateTime, "Last updated": item.lastUpdatedDateTime ?? item.riskLastUpdatedDateTime, "IP address": item.ipAddress, Location: item.location, "Additional information": item.additionalInfo, "Processing": item.isProcessing, "Deleted user": item.isDeleted };
    }
    return { id: item.id, primary, secondary, status, category, timestamp, properties: Object.fromEntries(Object.entries(properties).filter(([, value]) => value !== undefined && value !== null)), reference: { resource: definition.resource, endpoint: `${definition.endpoint}/${item.id}`, documentationUrl: `https://learn.microsoft.com/graph/api/resources/${definition.resource}`, portalUrl: "https://entra.microsoft.com", apiVersion: "v1.0" } };
  });
  const count = (key: string, value: unknown) => items.filter((item) => item[key] === value).length;
  const metric = (id: string, name: string, value: number) => ({ id, label: name, value });
  const metrics = [metric("total", section === "privileged-roles" ? "Active assignments" : section === "sign-in-activity" ? "Sign-in events" : section === "risky-events" ? "Risk detections" : "Users returned", items.length)];
  if (section === "mfa-registration" || section === "authentication-methods") metrics.push(metric("registered", "MFA registered", count("isMfaRegistered", true)), metric("unregistered", "Not registered", count("isMfaRegistered", false)), metric("capable", "MFA capable", count("isMfaCapable", true)), metric("passwordless", "Passwordless capable", count("isPasswordlessCapable", true)));
  else if (section === "identity-risk" || section === "risky-events") metrics.push(metric("high", "High risk", count("riskLevel", "high")), metric("medium", "Medium risk", count("riskLevel", "medium")), metric("low", "Low risk", count("riskLevel", "low")));
  else if (section === "privileged-roles") metrics.push(metric("principals", "Assigned principals", new Set(items.map((item) => item.principalId)).size), metric("roles", "Assigned roles", new Set(items.map((item) => item.roleDefinitionId)).size));
  else metrics.push(metric("success", "Successful sign-ins", rows.filter((row) => row.status === "Success").length), metric("failure", "Failed sign-ins", rows.filter((row) => row.status === "Failure").length));
  const distribution = new Map<string, number>();
  if (section === "authentication-methods") items.forEach((item) => { if (Array.isArray(item.methodsRegistered)) item.methodsRegistered.forEach((method) => distribution.set(label(method), (distribution.get(label(method)) ?? 0) + 1)); });
  else rows.forEach((row) => { const name = section === "identity-risk" || section === "risky-events" ? row.category! : row.status; distribution.set(name, (distribution.get(name) ?? 0) + 1); });
  return { section, title: definition.title, description: definition.description, source: "Microsoft Graph", state: rows.length ? "ready" : "empty", message: rows.length ? undefined : "Microsoft Graph returned no records for this tenant and reporting window.", fetchedAt, metrics, rows, charts: { bar: { title: section === "authentication-methods" ? "Registered methods" : "Record distribution", data: [...distribution].map(([name, value]) => ({ name, value })) } } };
}
