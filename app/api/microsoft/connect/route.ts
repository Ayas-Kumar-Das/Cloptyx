import { NextResponse } from "next/server";
import { currentUser } from "@/lib/current-user";
import { can } from "@/lib/rbac";
import { createOAuthState, microsoftAuthorizationUrl } from "@/lib/microsoft-oauth";

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.redirect(new URL("/", process.env.NEXTAUTH_URL ?? "http://localhost:3000"));
  if (!can(user.role, "tenants:manage")) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const state = createOAuthState(user.id);
  const response = NextResponse.redirect(microsoftAuthorizationUrl(state));
  response.cookies.set("cloptyx-oauth-state", state, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 600 });
  return response;
}
