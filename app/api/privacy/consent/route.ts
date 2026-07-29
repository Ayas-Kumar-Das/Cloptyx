import { NextRequest } from "next/server";
import { currentUser } from "@/lib/current-user";
import { db } from "@/lib/db";
import { CONSENT_VERSION } from "@/lib/privacy/catalog";
import { isSameOrigin } from "@/lib/security/request";

export async function GET() {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const consent = await db.privacyConsent.findUnique({ where: { userId_version: { userId: user.id, version: CONSENT_VERSION } } });
  return Response.json({ data: consent }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return Response.json({ error: "Invalid request origin" }, { status: 403 });
  const user = await currentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json() as { version?: string; functional?: boolean; analytics?: boolean; source?: string };
  if (body.version !== CONSENT_VERSION) return Response.json({ error: "Unsupported consent version" }, { status: 400 });
  const consent = await db.privacyConsent.upsert({
    where: { userId_version: { userId: user.id, version: CONSENT_VERSION } },
    update: { essential: true, functional: Boolean(body.functional), analytics: false, marketing: false, source: body.source?.slice(0, 40) || "settings", consentedAt: new Date() },
    create: { userId: user.id, version: CONSENT_VERSION, essential: true, functional: Boolean(body.functional), analytics: false, marketing: false, source: body.source?.slice(0, 40) || "settings" },
  });
  return Response.json({ data: consent }, { headers: { "Cache-Control": "private, no-store" } });
}
