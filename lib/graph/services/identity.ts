import type { NextRequest } from "next/server";
import { graphCollection } from "../client";

export type DirectoryUser = { id: string; displayName?: string; userPrincipalName?: string; mail?: string; accountEnabled?: boolean; userType?: string; assignedLicenses?: { skuId?: string }[]; createdDateTime?: string; externalUserState?: string; externalUserStateChangeDateTime?: string };
export type DirectoryGroup = { id: string; displayName?: string; groupTypes?: string[]; securityEnabled?: boolean; mailEnabled?: boolean; createdDateTime?: string };

export const getUsers = (request: NextRequest) => graphCollection<DirectoryUser>(request, "/users?$select=id,displayName,userPrincipalName,mail,accountEnabled,userType,assignedLicenses,createdDateTime,externalUserState,externalUserStateChangeDateTime&$top=999");
export const getGroups = (request: NextRequest) => graphCollection<DirectoryGroup>(request, "/groups?$select=id,displayName,groupTypes,securityEnabled,mailEnabled,createdDateTime&$top=999");
