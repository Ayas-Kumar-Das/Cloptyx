import { NextRequest } from "next/server";
import { currentUser } from "@/lib/current-user";
import { db } from "@/lib/db";
import { can } from "@/lib/rbac";
import { writeAudit } from "@/lib/audit";
import { isSameOrigin } from "@/lib/security/request";

export async function GET() {
  const actor = await currentUser();
  if (!actor || !can(actor.role, "users:read")) return Response.json({ error: "Forbidden" }, { status: actor ? 403 : 401 });
  const data = await db.appUser.findMany({ where: { organizationId: actor.organizationId, isTenantIdentity: false }, select: { id: true, name: true, email: true, role: true, tenantScope: true, status: true, lastLoginAt: true, createdAt: true, tenantAccess: { select: { tenant: { select: { id: true, displayName: true } } } } }, orderBy: { createdAt: "desc" } });
  return Response.json({ data });
}

export async function PATCH(request: NextRequest) {
  if (!isSameOrigin(request)) return Response.json({ error: "Invalid request origin" }, { status: 403 });
  const actor = await currentUser();
  if (!actor || !can(actor.role, "users:manage")) return Response.json({ error: "Forbidden" }, { status: actor ? 403 : 401 });
  const body = await request.json() as { id?: string; status?: "ACTIVE" | "SUSPENDED" | "DEACTIVATED"; role?: "SUPER_ADMIN" | "ADMIN" | "ANALYST"; tenantScope?: "ALL" | "SPECIFIC"; tenantIds?: string[] };
  if (!body.id || body.id === actor.id) return Response.json({ error: "You cannot modify your own access here" }, { status: 400 });
  const target = await db.appUser.findFirst({ where: { id: body.id, organizationId: actor.organizationId, isTenantIdentity: false } });
  if (!target || target.role === "OWNER") return Response.json({ error: "Owner access cannot be changed" }, { status: 403 });
  await db.$transaction(async (tx) => { await tx.appUser.update({ where: { id: target.id }, data: { ...(body.status ? { status: body.status, sessionVersion: { increment: 1 } } : {}), ...(body.role ? { role: body.role } : {}), ...(body.tenantScope ? { tenantScope: body.tenantScope } : {}) } }); if (body.tenantIds) { await tx.tenantAccess.deleteMany({ where: { userId: target.id } }); if (body.tenantScope === "SPECIFIC") await tx.tenantAccess.createMany({ data: body.tenantIds.map((tenantId) => ({ userId: target.id, tenantId })), skipDuplicates: true }); } });
  await writeAudit(request, { organizationId: actor.organizationId, actorId: actor.id, action: "user.updated", targetType: "user", targetId: target.id, metadata: body });
  return Response.json({ data: { updated: true } });
}

export async function DELETE(request: NextRequest) {
  if (!isSameOrigin(request)) return Response.json({ error: "Invalid request origin" }, { status: 403 });
  const actor = await currentUser();
  if (!actor || actor.role !== "OWNER") return Response.json({ error: "Only the Owner can delete users" }, { status: actor ? 403 : 401 });
  const { id } = await request.json() as { id?: string };
  if (!id || id === actor.id) return Response.json({ error: "Invalid user" }, { status: 400 });
  const target = await db.appUser.findFirst({ where: { id, organizationId: actor.organizationId, role: { not: "OWNER" }, isTenantIdentity: false } });
  if (!target) return Response.json({ error: "User not found" }, { status: 404 });
  await db.$transaction(async (tx) => {
    await tx.invitation.updateMany({ where: { invitedById: target.id }, data: { invitedById: actor.id } });
    await tx.appUser.delete({ where: { id: target.id } });
  });
  await writeAudit(request, { organizationId: actor.organizationId, actorId: actor.id, action: "user.deleted", targetType: "user", targetId: target.id, metadata: { email: target.email } });
  return Response.json({ data: { deleted: true } });
}
