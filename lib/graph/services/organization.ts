import type { NextRequest } from "next/server";
import { graphCollection, graphRequest } from "../client";

export type Organization = { id: string; displayName?: string; tenantType?: string; verifiedDomains?: { name: string; isDefault?: boolean; isVerified?: boolean }[] };
export type CurrentUser = { id: string; displayName?: string; userPrincipalName?: string; mail?: string };

export const getOrganizations = (request: NextRequest) => graphCollection<Organization>(request, "/organization?$select=id,displayName,tenantType,verifiedDomains");
export const getCurrentUser = (request: NextRequest) => graphRequest<CurrentUser>(request, "/me?$select=id,displayName,userPrincipalName,mail");
