import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { loadDashboardSection } from "@/lib/graph/models";
import { currentUser } from "@/lib/current-user";

export async function GET(request: NextRequest, context: { params: Promise<{ section: string }> }) {
  const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
  if (!token?.userId) return Response.json({ error: "Your Cloptyx session is unavailable. Sign in again." }, { status: 401 });
  const { section } = await context.params;
  if (["user-management", "tenant-management", "invitation-history", "platform-audit", "subscription"].includes(section)) {
    const user = await currentUser();
    if (!user || user.role === "ANALYST") return Response.json({ error: "Forbidden" }, { status: 403 });
    return Response.json({ data: { section, title: section.split("-").map((part) => part[0]?.toUpperCase() + part.slice(1)).join(" "), description: "Cloptyx platform administration", source: "Cloptyx", state: "ready", fetchedAt: new Date().toISOString(), metrics: [], rows: [], charts: {} } }, { headers: { "Cache-Control": "private, no-store" } });
  }
  const model = await loadDashboardSection(request, section);
  const status = model.state === "unauthenticated"
    ? 401
    : model.state === "permission"
      ? 403
      : model.state === "license"
        ? 424
        : model.state === "throttled"
          ? 429
          : model.state === "error"
            ? 502
            : 200;
  return Response.json({ data: model }, { status, headers: { "Cache-Control": "private, no-store" } });
}
