export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({
    status: "ok",
    service: "cloptyx",
    deployment: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local",
    timestamp: new Date().toISOString(),
  });
}
