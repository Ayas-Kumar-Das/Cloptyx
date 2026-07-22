import { hash } from "bcryptjs";
import { db } from "@/lib/db";
import { hashToken } from "@/lib/security/crypto";
import { passwordSchema } from "@/lib/validation/account";

export async function POST(request: Request) {
  const { token, password, confirmPassword } = await request.json() as { token?: string; password?: string; confirmPassword?: string };
  if (!token || password !== confirmPassword) return Response.json({ error: "Passwords do not match" }, { status: 400 });
  const parsed = passwordSchema.safeParse(password);
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  const reset = await db.passwordReset.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!reset || reset.usedAt || reset.expiresAt <= new Date()) return Response.json({ error: "This reset link is invalid or expired" }, { status: 410 });
  await db.$transaction([db.appUser.update({ where: { id: reset.userId }, data: { passwordHash: await hash(parsed.data, 12), sessionVersion: { increment: 1 } } }), db.passwordReset.update({ where: { id: reset.id }, data: { usedAt: new Date() } })]);
  return Response.json({ data: { reset: true } });
}
