export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({
    status: "ok",
    service: "cloptyx",
    timestamp: new Date().toISOString(),
  });
}
