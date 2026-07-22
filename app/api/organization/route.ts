import type { NextRequest } from "next/server";
import { getCurrentUser, getOrganizations } from "@/lib/graph/services/organization";
import { currentUser } from "@/lib/current-user";
import { db } from "@/lib/db";
import { canAccessTenant } from "@/lib/rbac";

export async function GET(request: NextRequest) {
  const platformUser = await currentUser();
  if (!platformUser) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const selectedId = request.cookies.get("cloptyx-tenant")?.value;
  const registered = await db.tenant.findMany({ where: { organizationId: platformUser.organizationId, disabledAt: null }, orderBy: [{ pinned: "desc" }, { connectedAt: "desc" }] });
  const selected = registered.find((tenant) => tenant.id === selectedId && canAccessTenant(platformUser, tenant.id)) ?? registered.find((tenant) => canAccessTenant(platformUser, tenant.id));
  if (!selected) return Response.json({ data: null, state: "no-tenant", signedInUser: { name: platformUser.name, email: platformUser.email } });
  const [organizationResult, meResult] = await Promise.all([
    getOrganizations(request),
    getCurrentUser(request),
  ]);
  if (!organizationResult.ok) return Response.json({ data: { id: selected.id, name: selected.displayName, primaryDomain: selected.primaryDomain, connectionStatus: selected.connectionStatus, signedInUser: { name: platformUser.name, email: platformUser.email }, source: "Tenant registry" }, warning: organizationResult.error }, { headers: { "Cache-Control": "private, no-store" } });
  const organization = organizationResult.data.items[0];
  if (!organization) return Response.json({ data: null, state: "empty" });
  const defaultDomain = organization.verifiedDomains?.find((domain) => domain.isDefault)?.name ?? null;
  return Response.json({ data: { id: selected.id, microsoftTenantId: organization.id, name: organization.displayName ?? selected.displayName, primaryDomain: defaultDomain ?? selected.primaryDomain, connectionStatus: selected.connectionStatus, signedInUser: { name: platformUser.name, email: platformUser.email }, microsoftAccount: meResult.ok ? { id: meResult.data.id, name: meResult.data.displayName, email: meResult.data.mail ?? meResult.data.userPrincipalName } : null, source: "Microsoft Graph" } }, { headers: { "Cache-Control": "private, no-store" } });
}
