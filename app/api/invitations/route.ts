import { NextRequest } from "next/server";
import { currentUser } from "@/lib/current-user";
import { can } from "@/lib/rbac";
import { db } from "@/lib/db";
import { invitationSchema } from "@/lib/validation/account";
import { hashToken, secureCode } from "@/lib/security/crypto";
import { invitationEmail, sendEmail } from "@/lib/email";
import { writeAudit } from "@/lib/audit";
import { isSameOrigin } from "@/lib/security/request";
import { getUsers } from "@/lib/graph/services/identity";

export async function GET() {
  const user = await currentUser();
  if (!user || !can(user.role, "users:read")) return Response.json({ error: "Forbidden" }, { status: user ? 403 : 401 });
  const data = await db.invitation.findMany({ where: { organizationId: user.organizationId }, include: { invitedBy: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take: 200 });
  return Response.json({ data: data.map(({ codeHash, ...invitation }) => { void codeHash; return invitation; }) });
}

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return Response.json({ error: "Invalid request origin" }, { status: 403 });
  const user = await currentUser();
  if (!user || !can(user.role, "invitations:manage")) return Response.json({ error: "Forbidden" }, { status: user ? 403 : 401 });
  const parsed = invitationSchema.safeParse(await request.json());
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  if (user.role === "ADMIN" && parsed.data.role !== "ANALYST") return Response.json({ error: "Admins can invite Analysts only" }, { status: 403 });
  const exists = await db.appUser.findUnique({ where: { email: parsed.data.email } });
  if (exists) return Response.json({ error: "An account already exists for this email" }, { status: 409 });
  const directory = await getUsers(request);
  const matchedUser = directory.ok
    ? directory.data.items.find((candidate) => [candidate.mail, candidate.userPrincipalName].some((address) => address?.toLowerCase() === parsed.data.email))
    : undefined;
  const name = matchedUser?.displayName?.trim() || "Invited user";
  const code = secureCode();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const invitation = await db.invitation.create({ data: { ...parsed.data, name, expiresAt, organizationId: user.organizationId, invitedById: user.id, codeHash: hashToken(`${parsed.data.email}:${code}`) } });
  const mail = await sendEmail(invitation.email, "You are invited to Cloptyx", invitationEmail(invitation.id, invitation.name, code, invitation.expiresAt));
  await writeAudit(request, { organizationId: user.organizationId, actorId: user.id, action: "invitation.created", targetType: "invitation", targetId: invitation.id, metadata: { email: invitation.email, role: invitation.role } });
  return Response.json({ data: { id: invitation.id, delivered: mail.delivered, ...(mail.preview ? { developmentCode: code } : {}) } }, { status: 201 });
}
