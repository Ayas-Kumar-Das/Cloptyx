import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { encryptSecret } from "@/lib/security/crypto";
import { consentVersion } from "@/lib/permissions/catalog";
import { exchangeMicrosoftCode, verifyOAuthState } from "@/lib/microsoft-oauth";
import { writeAudit } from "@/lib/audit";

type GraphOrganization = { id: string; displayName?: string; countryLetterCode?: string; tenantType?: string; verifiedDomains?: Array<{ name: string; isDefault?: boolean }> };

export async function GET(request: NextRequest) {
  const base = process.env.NEXTAUTH_URL ?? request.nextUrl.origin;
  const state = request.nextUrl.searchParams.get("state") ?? "";
  const code = request.nextUrl.searchParams.get("code");
  const verified = verifyOAuthState(state);
  if (!code || !verified || request.cookies.get("cloptyx-oauth-state")?.value !== state) return NextResponse.redirect(new URL("/dashboard/tenant-management?connection=invalid", base));
  try {
    const user = await db.appUser.findUnique({ where: { id: verified.userId } });
    if (!user || user.status !== "ACTIVE") throw new Error("User is no longer active");
    const token = await exchangeMicrosoftCode(code);
    const graphResponse = await fetch("https://graph.microsoft.com/v1.0/organization?$select=id,displayName,countryLetterCode,tenantType,verifiedDomains", { headers: { Authorization: `Bearer ${token.access_token}` }, cache: "no-store" });
    const graph = await graphResponse.json() as { value?: GraphOrganization[]; error?: { message?: string } };
    const organization = graph.value?.[0];
    if (!graphResponse.ok || !organization?.id) throw new Error(graph.error?.message ?? "Organization data unavailable");
    const existingTenant = await db.tenant.findUnique({ where: { microsoftTenantId: organization.id } });
    const previousOrganizationId = existingTenant?.organizationId;
    const scopes = token.scope?.split(/\s+/).filter(Boolean) ?? [];
    const tenant = await db.$transaction(async (tx) => {
      const connected = await tx.tenant.upsert({
        where: { microsoftTenantId: organization.id },
        update: { organizationId: user.organizationId, displayName: organization.displayName ?? organization.id, primaryDomain: organization.verifiedDomains?.find((domain) => domain.isDefault)?.name, tenantType: organization.tenantType, country: organization.countryLetterCode, lastConsentAt: new Date(), consentVersion, grantedScopes: scopes, permissionStatus: "granted", connectionStatus: "CONNECTED", encryptedRefreshToken: encryptSecret(token.refresh_token), disabledAt: null },
        create: { organizationId: user.organizationId, microsoftTenantId: organization.id, displayName: organization.displayName ?? organization.id, primaryDomain: organization.verifiedDomains?.find((domain) => domain.isDefault)?.name, tenantType: organization.tenantType, country: organization.countryLetterCode, lastConsentAt: new Date(), consentVersion, grantedScopes: scopes, permissionStatus: "granted", connectionStatus: "CONNECTED", encryptedRefreshToken: encryptSecret(token.refresh_token) },
      });
      await tx.tenantAccess.upsert({
        where: { userId_tenantId: { userId: user.id, tenantId: connected.id } },
        update: {},
        create: { userId: user.id, tenantId: connected.id },
      });
      await tx.consentHistory.create({ data: { tenantId: connected.id, userId: user.id, version: consentVersion, scopes, status: "granted" } });
      return connected;
    });
    const action = previousOrganizationId && previousOrganizationId !== user.organizationId
      ? "tenant.transferred"
      : existingTenant
        ? "tenant.reconnected"
        : "tenant.connected";
    await writeAudit(request, { organizationId: user.organizationId, actorId: user.id, action, targetType: "tenant", targetId: tenant.id, metadata: { microsoftTenantId: tenant.microsoftTenantId, consentVersion, previousOrganizationId } });
    const response = NextResponse.redirect(new URL("/dashboard/overview?connection=success", base));
    response.cookies.delete("cloptyx-oauth-state");
    response.cookies.set("cloptyx-tenant", tenant.id, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 30 * 24 * 60 * 60 });
    return response;
  } catch (error) {
    console.error("Microsoft tenant connection failed", error);
    return NextResponse.redirect(new URL("/dashboard/tenant-management?connection=failed", base));
  }
}
