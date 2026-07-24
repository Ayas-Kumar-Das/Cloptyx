import { hash } from "bcryptjs";
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { hashToken } from "@/lib/security/crypto";
import { passwordSchema } from "@/lib/validation/account";
import { rateLimit } from "@/lib/rate-limit";
import { isSameOrigin } from "@/lib/security/request";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return Response.json({ error: "Invalid request origin" }, { status: 403 });
  const body = await request.json() as { invitationId?: string; code?: string; password?: string; confirmPassword?: string };
  const invitationId = body.invitationId?.trim() ?? "";
  const key = `invite:${request.headers.get("x-forwarded-for") ?? "unknown"}:${invitationId}`;
  if (!rateLimit(key, 10, 15 * 60_000).allowed) return Response.json({ error: "Too many attempts. Try again later." }, { status: 429 });
  if (!invitationId || !/^\d{6}$/.test(body.code ?? "") || body.password !== body.confirmPassword) return Response.json({ error: "Check the invitation details and try again" }, { status: 400 });
  const validPassword = passwordSchema.safeParse(body.password);
  if (!validPassword.success) return Response.json({ error: validPassword.error.issues[0]?.message }, { status: 400 });
  const invitation = await db.invitation.findUnique({ where: { id: invitationId } });
  if (!invitation || invitation.status !== "PENDING" || invitation.codeHash !== hashToken(`${invitation.email}:${body.code}`)) return Response.json({ error: "This invitation link or activation code is incorrect" }, { status: 400 });
  if (invitation.expiresAt <= new Date()) { await db.invitation.update({ where: { id: invitation.id }, data: { status: "EXPIRED" } }); return Response.json({ error: "This invitation has expired" }, { status: 410 }); }
  await db.$transaction(async (tx) => {
    const user = await tx.appUser.create({ data: { organizationId: invitation.organizationId, email: invitation.email, name: invitation.name, passwordHash: await hash(validPassword.data, 12), role: invitation.role, tenantScope: invitation.tenantScope, status: "ACTIVE", emailVerified: new Date() } });
    if (invitation.tenantScope === "SPECIFIC") await tx.tenantAccess.createMany({ data: invitation.tenantIds.map((tenantId) => ({ userId: user.id, tenantId })), skipDuplicates: true });
    await tx.invitation.update({ where: { id: invitation.id }, data: { status: "ACCEPTED", acceptedAt: new Date() } });
    await tx.auditLog.create({ data: { organizationId: invitation.organizationId, actorId: user.id, action: "account.activated", targetType: "user", targetId: user.id } });
  });
  return Response.json({ data: { accepted: true } });
}
