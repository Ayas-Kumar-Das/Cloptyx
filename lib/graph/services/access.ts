import type { NextRequest } from "next/server";
import { graphCollection } from "../client";

export type ConditionalAccessPolicy = { id: string; displayName?: string; state?: string; createdDateTime?: string; modifiedDateTime?: string; conditions?: { users?: { includeUsers?: string[]; excludeUsers?: string[] }; applications?: { includeApplications?: string[] }; clientAppTypes?: string[] }; grantControls?: { builtInControls?: string[]; authenticationStrength?: { displayName?: string } }; sessionControls?: Record<string, unknown> };

export const getConditionalAccessPolicies = (request: NextRequest) => graphCollection<ConditionalAccessPolicy>(request, "/identity/conditionalAccess/policies?$select=id,displayName,state,createdDateTime,modifiedDateTime,conditions,grantControls,sessionControls");
