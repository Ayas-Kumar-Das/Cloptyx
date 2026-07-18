import type { NextRequest } from "next/server";
import { getCurrentUser, getOrganizations } from "@/lib/graph/services/organization";

export async function GET(request: NextRequest) {
  const [organizationResult, meResult] = await Promise.all([
    getOrganizations(request),
    getCurrentUser(request),
  ]);
  if (!organizationResult.ok) return Response.json({ error: organizationResult.error }, { status: organizationResult.error.status || 500 });
  const organization = organizationResult.data.items[0];
  if (!organization) return Response.json({ data: null, state: "empty" });
  const defaultDomain = organization.verifiedDomains?.find((domain) => domain.isDefault)?.name ?? null;
  return Response.json({ data: { id: organization.id, name: organization.displayName ?? "Microsoft 365 tenant", primaryDomain: defaultDomain, signedInUser: meResult.ok ? { id: meResult.data.id, name: meResult.data.displayName, email: meResult.data.mail ?? meResult.data.userPrincipalName } : null, source: "Microsoft Graph" } }, { headers: { "Cache-Control": "private, no-store" } });
}
