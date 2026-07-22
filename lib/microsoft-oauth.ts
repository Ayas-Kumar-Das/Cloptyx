import { createHmac, timingSafeEqual } from "node:crypto";
import { fullConsentScopes } from "@/lib/permissions/catalog";

const authority = "https://login.microsoftonline.com/organizations/oauth2/v2.0";

function required(name: string) {
  const value = process.env[name];
  if (!value || value.startsWith("PASTE_")) throw new Error(`${name} is not configured`);
  return value;
}

export function microsoftRedirectUri() {
  return `${(process.env.NEXTAUTH_URL ?? "http://localhost:3000").replace(/\/$/, "")}/api/microsoft/callback`;
}

export function createOAuthState(userId: string) {
  const payload = Buffer.from(JSON.stringify({ userId, nonce: crypto.randomUUID(), expires: Date.now() + 10 * 60_000 })).toString("base64url");
  const signature = createHmac("sha256", required("NEXTAUTH_SECRET")).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifyOAuthState(state: string) {
  const [payload, signature] = state.split(".");
  if (!payload || !signature) return null;
  const expected = createHmac("sha256", required("NEXTAUTH_SECRET")).update(payload).digest("base64url");
  const left = Buffer.from(signature); const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { userId: string; expires: number };
  return parsed.expires > Date.now() ? parsed : null;
}

export function microsoftAuthorizationUrl(state: string) {
  const url = new URL(`${authority}/authorize`);
  url.search = new URLSearchParams({ client_id: required("MICROSOFT_CLIENT_ID"), response_type: "code", redirect_uri: microsoftRedirectUri(), response_mode: "query", scope: fullConsentScopes.join(" "), state, prompt: "consent" }).toString();
  return url.toString();
}

export async function exchangeMicrosoftCode(code: string) {
  const response = await fetch(`${authority}/token`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: required("MICROSOFT_CLIENT_ID"), client_secret: required("MICROSOFT_CLIENT_SECRET"), code, redirect_uri: microsoftRedirectUri(), grant_type: "authorization_code", scope: fullConsentScopes.join(" ") }), cache: "no-store" });
  const payload = await response.json() as { access_token?: string; refresh_token?: string; scope?: string; error_description?: string };
  if (!response.ok || !payload.access_token || !payload.refresh_token) throw new Error(payload.error_description ?? "Microsoft token exchange failed");
  return payload as Required<Pick<typeof payload, "access_token" | "refresh_token">> & typeof payload;
}

export async function refreshMicrosoftToken(refreshToken: string) {
  const response = await fetch(`${authority}/token`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: required("MICROSOFT_CLIENT_ID"), client_secret: required("MICROSOFT_CLIENT_SECRET"), refresh_token: refreshToken, grant_type: "refresh_token", scope: fullConsentScopes.join(" ") }), cache: "no-store" });
  const payload = await response.json() as { access_token?: string; refresh_token?: string; expires_in?: number; scope?: string; error_description?: string };
  if (!response.ok || !payload.access_token) throw new Error(payload.error_description ?? "Microsoft token refresh failed");
  return payload;
}
