import { NextRequest } from "next/server";
import { currentUser } from "@/lib/current-user";
import { db } from "@/lib/db";
import { canAccessTenant } from "@/lib/rbac";
import { isSameOrigin } from "@/lib/security/request";

export async function GET() {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const tenants = await db.tenant.findMany({ where: { organizationId: user.organizationId, disabledAt: null }, orderBy: [{ pinned: "desc" }, { lastSyncAt: "desc" }, { displayName: "asc" }] });
  return Response.json({ data: tenants.filter((tenant) => canAccessTenant(user, tenant.id)).map(({ encryptedRefreshToken, ...tenant }) => { void encryptedRefreshToken; return tenant; }) }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return Response.json({ error: "Invalid request origin" }, { status: 403 });
  const user = await currentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { tenantId } = await request.json() as { tenantId?: string };
  if (!tenantId || !canAccessTenant(user, tenantId)) return Response.json({ error: "Forbidden" }, { status: 403 });
  const tenant = await db.tenant.findFirst({ where: { id: tenantId, organizationId: user.organizationId, disabledAt: null } });
  if (!tenant) return Response.json({ error: "Tenant not found" }, { status: 404 });
  const response = Response.json({ data: { id: tenant.id } });
  response.headers.append("Set-Cookie", `cloptyx-tenant=${encodeURIComponent(tenant.id)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${process.env.NODE_ENV === "production" ? "; Secure" : ""}`);
  return response;
}
