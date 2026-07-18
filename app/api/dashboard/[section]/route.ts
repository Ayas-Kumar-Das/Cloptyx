import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { loadDashboardSection } from "@/lib/graph/models";

export async function GET(request: NextRequest, context: { params: Promise<{ section: string }> }) {
  const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
  if (!token?.accessToken) return Response.json({ error: "Your Microsoft access token is unavailable. Sign out and sign in again." }, { status: 401 });
  const { section } = await context.params;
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
