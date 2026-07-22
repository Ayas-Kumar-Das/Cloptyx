import { randomBytes } from "node:crypto";
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { hashToken } from "@/lib/security/crypto";
import { resetEmail, sendEmail } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  const { email: raw } = await request.json() as { email?: string };
  const email = raw?.trim().toLowerCase();
  const neutral = Response.json({ data: { message: "If the account exists, a reset link has been sent." } });
  if (!email || !rateLimit(`forgot:${request.headers.get("x-forwarded-for") ?? "unknown"}`, 5, 60 * 60_000).allowed) return neutral;
  const user = await db.appUser.findUnique({ where: { email } });
  if (!user || user.status !== "ACTIVE") return neutral;
  const token = randomBytes(32).toString("base64url");
  await db.passwordReset.create({ data: { userId: user.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + 60 * 60_000) } });
  await sendEmail(user.email, "Reset your Cloptyx password", resetEmail(user.name, token));
  return neutral;
}
