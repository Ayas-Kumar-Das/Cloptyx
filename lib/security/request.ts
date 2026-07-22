import type { NextRequest } from "next/server";

export function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return process.env.NODE_ENV !== "production";
  const expected = new URL(process.env.NEXTAUTH_URL ?? request.nextUrl.origin).origin;
  return origin === expected;
}
