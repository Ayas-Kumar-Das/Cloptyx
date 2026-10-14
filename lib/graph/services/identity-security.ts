import type { NextRequest } from "next/server";
import { graphCollection } from "../client";

export type IdentitySecurityObject = Record<string, unknown> & { id: string };

export const getRoleAssignments = (request: NextRequest) => graphCollection<IdentitySecurityObject>(request, "/roleManagement/directory/roleAssignments?$expand=principal,roleDefinition");
export const getAuthenticationRegistrations = (request: NextRequest) => graphCollection<IdentitySecurityObject>(request, "/reports/authenticationMethods/userRegistrationDetails");
export const getRiskyUsers = (request: NextRequest) => graphCollection<IdentitySecurityObject>(request, "/identityProtection/riskyUsers");
export const getRiskDetections = (request: NextRequest) => graphCollection<IdentitySecurityObject>(request, "/identityProtection/riskDetections");

// Keep activity queries bounded to the reporting window, then follow Graph next links.
export function getSignIns(request: NextRequest) {
  const since = new Date(Date.now() - 7 * 24 * 60 * 60_000).toISOString();
  return graphCollection<IdentitySecurityObject>(request, `/auditLogs/signIns?$filter=createdDateTime ge ${since}&$top=100&$orderby=createdDateTime desc`, { cacheSeconds: 30 });
}
