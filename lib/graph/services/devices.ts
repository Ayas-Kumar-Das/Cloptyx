import type { NextRequest } from "next/server";
import { graphCollection } from "../client";

export type GraphObject = Record<string, unknown> & { id: string };
export type DirectoryDevice = GraphObject & { displayName?: string; operatingSystem?: string; operatingSystemVersion?: string; accountEnabled?: boolean; trustType?: string; approximateLastSignInDateTime?: string; registrationDateTime?: string };
export type ManagedDevice = GraphObject & { deviceName?: string; userDisplayName?: string; operatingSystem?: string; osVersion?: string; complianceState?: string; managementState?: string; managedDeviceOwnerType?: string; lastSyncDateTime?: string; enrolledDateTime?: string; serialNumber?: string; isEncrypted?: boolean; azureADRegistered?: boolean; manufacturer?: string; model?: string; userPrincipalName?: string; azureADDeviceId?: string; deviceEnrollmentType?: string; deviceRegistrationState?: string; totalStorageSpaceInBytes?: number; freeStorageSpaceInBytes?: number; jailBroken?: string; partnerReportedThreatState?: string };
export type IntunePolicy = GraphObject & { displayName?: string; description?: string; createdDateTime?: string; lastModifiedDateTime?: string; version?: number; roleScopeTagIds?: string[]; "@odata.type"?: string };

const beta = (path: string) => `https://graph.microsoft.com/beta${path}`;

export const getDirectoryDevices = (request: NextRequest) => graphCollection<DirectoryDevice>(request, "/devices?$select=id,displayName,operatingSystem,operatingSystemVersion,accountEnabled,trustType,approximateLastSignInDateTime,registrationDateTime&$top=999");
export const getManagedDevices = (request: NextRequest) => graphCollection<ManagedDevice>(request, "/deviceManagement/managedDevices?$top=999");
export const getDeviceConfigurations = (request: NextRequest) => graphCollection<IntunePolicy>(request, "/deviceManagement/deviceConfigurations?$top=999");
export const getConfigurationPolicies = (request: NextRequest) => graphCollection<IntunePolicy>(request, "/deviceManagement/configurationPolicies?$top=999");
export const getCompliancePolicies = (request: NextRequest) => graphCollection<IntunePolicy>(request, "/deviceManagement/deviceCompliancePolicies?$top=999");
export const getSecurityBaselineIntents = (request: NextRequest) => graphCollection<IntunePolicy>(request, beta("/deviceManagement/intents?$top=999"));
export const getSecurityBaselineTemplates = (request: NextRequest) => graphCollection<IntunePolicy>(request, beta("/deviceManagement/templates?$top=999"));
export const getPowerShellScripts = (request: NextRequest) => graphCollection<IntunePolicy>(request, beta("/deviceManagement/deviceManagementScripts?$top=999"));
export const getShellScripts = (request: NextRequest) => graphCollection<IntunePolicy>(request, beta("/deviceManagement/deviceShellScripts?$top=999"));
export const getRemediationScripts = (request: NextRequest) => graphCollection<IntunePolicy>(request, beta("/deviceManagement/deviceHealthScripts?$top=999"));
export const getUpdateRings = (request: NextRequest) => graphCollection<IntunePolicy>(request, "/deviceManagement/deviceConfigurations?$filter=isof('microsoft.graph.windowsUpdateForBusinessConfiguration')&$top=999");
export const getFeatureUpdateProfiles = (request: NextRequest) => graphCollection<IntunePolicy>(request, beta("/deviceManagement/windowsFeatureUpdateProfiles?$top=999"));
export const getQualityUpdateProfiles = (request: NextRequest) => graphCollection<IntunePolicy>(request, beta("/deviceManagement/windowsQualityUpdateProfiles?$top=999"));
export const getDriverUpdateProfiles = (request: NextRequest) => graphCollection<IntunePolicy>(request, beta("/deviceManagement/windowsDriverUpdateProfiles?$top=999"));
export const getEnrollmentConfigurations = (request: NextRequest) => graphCollection<IntunePolicy>(request, "/deviceManagement/deviceEnrollmentConfigurations?$top=999");
export const getAutopilotProfiles = (request: NextRequest) => graphCollection<IntunePolicy>(request, "/deviceManagement/windowsAutopilotDeploymentProfiles?$top=999");
export const getEndpointSecurityIntents = (request: NextRequest) => graphCollection<IntunePolicy>(request, beta("/deviceManagement/intents?$top=999"));
