import type { NextRequest } from "next/server";
import { graphCollection } from "../client";

export type AuditEvent = { id?: string; correlationId?: string; activityDateTime?: string; activityDisplayName?: string; category?: string; result?: string; initiatedBy?: { user?: { id?: string; displayName?: string; userPrincipalName?: string }; app?: { displayName?: string } }; targetResources?: { id?: string; displayName?: string; type?: string }[] };

export const getDirectoryAudits = (request: NextRequest) => graphCollection<AuditEvent>(request, "/auditLogs/directoryAudits?$top=100&$orderby=activityDateTime desc", { cacheSeconds: 30 });
