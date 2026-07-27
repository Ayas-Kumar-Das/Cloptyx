import type { NextRequest } from "next/server";
import { graphCollection } from "../client";

export type AccessObject = Record<string, unknown> & { id: string; displayName?: string; createdDateTime?: string; modifiedDateTime?: string };
export type ConditionalAccessPolicy = AccessObject & { state?: string; conditions?: { users?: { includeUsers?: string[]; excludeUsers?: string[]; includeGroups?: string[]; excludeGroups?: string[]; includeRoles?: string[]; excludeRoles?: string[] }; applications?: { includeApplications?: string[]; excludeApplications?: string[]; includeUserActions?: string[]; authenticationContextClassReferences?: string[] }; clientAppTypes?: string[]; platforms?: Record<string, unknown>; locations?: Record<string, unknown>; signInRiskLevels?: string[]; userRiskLevels?: string[]; devices?: Record<string, unknown> }; grantControls?: { operator?: string; builtInControls?: string[]; customAuthenticationFactors?: string[]; termsOfUse?: string[]; authenticationStrength?: { id?: string; displayName?: string } }; sessionControls?: Record<string, unknown> };

export const getConditionalAccessPolicies = (request: NextRequest) => graphCollection<ConditionalAccessPolicy>(request, "/identity/conditionalAccess/policies?$top=999");
export const getAuthenticationStrengths = (request: NextRequest) => graphCollection<AccessObject>(request, "/policies/authenticationStrengthPolicies?$top=999");
export const getNamedLocations = (request: NextRequest) => graphCollection<AccessObject>(request, "/identity/conditionalAccess/namedLocations?$top=999");
export const getAccessReviews = (request: NextRequest) => graphCollection<AccessObject>(request, "/identityGovernance/accessReviews/definitions?$top=999");
export const getAccessPackageCatalogs = (request: NextRequest) => graphCollection<AccessObject>(request, "/identityGovernance/entitlementManagement/catalogs?$top=999");
export const getAccessPackages = (request: NextRequest) => graphCollection<AccessObject>(request, "/identityGovernance/entitlementManagement/accessPackages?$top=999");
