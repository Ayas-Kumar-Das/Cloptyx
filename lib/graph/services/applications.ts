import type { NextRequest } from "next/server";
import { graphCollection } from "../client";

export type ServicePrincipal = { id: string; displayName?: string; accountEnabled?: boolean; appId?: string; servicePrincipalType?: string; createdDateTime?: string };
export type IntuneApplication = { id: string; displayName?: string; publisher?: string; createdDateTime?: string; lastModifiedDateTime?: string; "@odata.type"?: string };
export type Credential = { keyId?: string; displayName?: string; startDateTime?: string; endDateTime?: string; type?: string; usage?: string };
export type AppRegistration = { id: string; appId?: string; displayName?: string; createdDateTime?: string; passwordCredentials?: Credential[]; keyCredentials?: Credential[] };

export const getServicePrincipals = (request: NextRequest) => graphCollection<ServicePrincipal>(request, "/servicePrincipals?$select=id,displayName,accountEnabled,appId,servicePrincipalType,createdDateTime&$top=999");
export const getIntuneApplications = (request: NextRequest) => graphCollection<IntuneApplication>(request, "/deviceAppManagement/mobileApps?$select=id,displayName,publisher,createdDateTime,lastModifiedDateTime&$top=999");
export const getAppRegistrations = (request: NextRequest) => graphCollection<AppRegistration>(request, "/applications?$select=id,appId,displayName,createdDateTime,passwordCredentials,keyCredentials&$top=999");
