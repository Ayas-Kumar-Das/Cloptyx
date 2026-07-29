import { hash } from "bcryptjs";
import { NextRequest } from "next/server";
import { writeAudit } from "@/lib/audit";
import { currentUser } from "@/lib/current-user";
import { db } from "@/lib/db";
import { isSameOrigin } from "@/lib/security/request";
import { passwordSchema } from "@/lib/validation/account";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(request)) return Response.json({ error: "Invalid request origin" }, { status: 403 });
  const actor = await currentUser();
  if (!actor || actor.role !== "OWNER") return Response.json({ error: "Only the Owner can change user passwords" }, { status: actor ? 403 : 401 });

  const { id } = await context.params;
  const body = await request.json() as { password?: string };
  const parsed = passwordSchema.safeParse(body.password);
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Password does not meet security requirements" }, { status: 400 });
  if (id === actor.id) return Response.json({ error: "Use account settings to change your own password" }, { status: 400 });

  const target = await db.appUser.findFirst({
    where: { id, organizationId: actor.organizationId, role: { not: "OWNER" } },
    select: { id: true, email: true },
  });
  if (!target) return Response.json({ error: "User not found" }, { status: 404 });

  await db.appUser.update({
    where: { id: target.id },
    data: { passwordHash: await hash(parsed.data, 12), sessionVersion: { increment: 1 } },
  });
  await writeAudit(request, {
    organizationId: actor.organizationId,
    actorId: actor.id,
    action: "user.password_changed_by_owner",
    targetType: "user",
    targetId: target.id,
    metadata: { email: target.email },
  });
  return Response.json({ data: { updated: true } });
}
