import type { NextRequest } from "next/server";
import { graphCollection } from "../client";

export type DirectoryDevice = { id: string; displayName?: string; operatingSystem?: string; operatingSystemVersion?: string; accountEnabled?: boolean; trustType?: string; approximateLastSignInDateTime?: string; registrationDateTime?: string };
export type ManagedDevice = { id: string; deviceName?: string; userDisplayName?: string; operatingSystem?: string; osVersion?: string; complianceState?: string; managementState?: string; managedDeviceOwnerType?: string; lastSyncDateTime?: string; enrolledDateTime?: string; serialNumber?: string; isEncrypted?: boolean; azureADRegistered?: boolean };
export type IntunePolicy = { id: string; displayName?: string; createdDateTime?: string; lastModifiedDateTime?: string; "@odata.type"?: string };

export const getDirectoryDevices = (request: NextRequest) => graphCollection<DirectoryDevice>(request, "/devices?$select=id,displayName,operatingSystem,operatingSystemVersion,accountEnabled,trustType,approximateLastSignInDateTime,registrationDateTime&$top=999");
export const getManagedDevices = (request: NextRequest) => graphCollection<ManagedDevice>(request, "/deviceManagement/managedDevices?$select=id,deviceName,userDisplayName,operatingSystem,osVersion,complianceState,managementState,managedDeviceOwnerType,lastSyncDateTime,enrolledDateTime,serialNumber,isEncrypted,azureADRegistered&$top=999");
export const getDeviceConfigurations = (request: NextRequest) => graphCollection<IntunePolicy>(request, "/deviceManagement/deviceConfigurations?$select=id,displayName,createdDateTime,lastModifiedDateTime&$top=999");
export const getCompliancePolicies = (request: NextRequest) => graphCollection<IntunePolicy>(request, "/deviceManagement/deviceCompliancePolicies?$select=id,displayName,createdDateTime,lastModifiedDateTime&$top=999");
