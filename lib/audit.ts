import type { NextRequest } from "next/server";
import { db } from "@/lib/db";
import type { Prisma } from "@prisma/client";

export async function writeAudit(request: NextRequest | null, entry: { organizationId: string; actorId?: string; action: string; targetType: string; targetId?: string; metadata?: Record<string, unknown> }) {
  await db.auditLog.create({ data: { ...entry, metadata: entry.metadata as Prisma.InputJsonValue | undefined, ipAddress: request?.headers.get("x-forwarded-for")?.split(",")[0]?.trim(), userAgent: request?.headers.get("user-agent") } });
}
