import { currentUser } from "@/lib/current-user";
import { db } from "@/lib/db";
import { can } from "@/lib/rbac";
export async function GET() { const user = await currentUser(); if (!user || !can(user.role, "audit:read")) return Response.json({ error: "Forbidden" }, { status: user ? 403 : 401 }); const data = await db.auditLog.findMany({ where: { organizationId: user.organizationId }, include: { actor: { select: { name: true, email: true } } }, orderBy: { createdAt: "desc" }, take: 500 }); return Response.json({ data }); }
