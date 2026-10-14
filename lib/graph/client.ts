import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import type { GraphCollection, GraphFailure, GraphResult } from "./types";
import { db } from "@/lib/db";
import { canAccessTenant } from "@/lib/rbac";
import { decryptSecret, encryptSecret } from "@/lib/security/crypto";
import { refreshMicrosoftToken } from "@/lib/microsoft-oauth";
import { memoizeRequest, singleFlight } from "./request-work";

const GRAPH_ROOT = "https://graph.microsoft.com/v1.0";
const REQUEST_TIMEOUT_MS = 15_000;
const CACHE_TTL_MS = 60_000;
const MAX_PAGES = 20;

type CacheEntry = { expiresAt: number; fetchedAt: string; value: unknown };
const responseCache = new Map<string, CacheEntry>();
const inFlightRequests = new Map<string, Promise<GraphResult<unknown>>>();
const accessTokens = new Map<string, { value: string; expiresAt: number; consentAt: number }>();
type GraphContext = { accessToken: string | null; tenantId: string | null };
const refreshInFlight = singleFlight<GraphContext>();

function failure(status: number, code?: string, graphMessage?: string, retryAfterSeconds?: number): GraphFailure {
  if (status === 401) return { state: "unauthenticated", status, code, message: "Your Microsoft session expired. Sign in again." };
  if (status === 403) {
    const license = /license|subscription|premium/i.test(`${code ?? ""} ${graphMessage ?? ""}`);
    return {
      state: license ? "license" : "permission",
      status,
      code,
      message: license
        ? "This tenant may not have the Microsoft license required for this data."
        : "Cloptyx does not currently have permission to read this data.",
    };
  }
  if (status === 404) return { state: "license", status, code, message: "This Microsoft Graph resource is unavailable for the tenant." };
  if (status === 429) return { state: "throttled", status, code, retryAfterSeconds, message: "Microsoft Graph is throttling requests. Retry shortly." };
  return { state: "error", status, code, message: status >= 500 ? "Microsoft Graph is temporarily unavailable." : graphMessage || "The Microsoft Graph request failed." };
}

async function resolveContext(request: NextRequest): Promise<GraphContext> {
  const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
  if (typeof token?.userId !== "string") return { accessToken: null, tenantId: null };
  const user = await db.appUser.findUnique({ where: { id: token.userId }, select: { status: true, organizationId: true, role: true, tenantScope: true, tenantAccess: { select: { tenantId: true } } } });
  if (!user || user.status !== "ACTIVE") return { accessToken: null, tenantId: null };
  const requestedTenantId = request.cookies.get("cloptyx-tenant")?.value;
  const candidates = await db.tenant.findMany({ where: { organizationId: user.organizationId, disabledAt: null }, orderBy: [{ pinned: "desc" }, { lastSyncAt: "desc" }, { connectedAt: "desc" }], select: { id: true, microsoftTenantId: true, lastConsentAt: true, encryptedRefreshToken: true } });
  const tenant = candidates.find((item) => item.id === requestedTenantId && canAccessTenant(user, item.id)) ?? candidates.find((item) => canAccessTenant(user, item.id));
  if (!tenant) return { accessToken: null, tenantId: null };
  const consentAt = tenant.lastConsentAt?.getTime() ?? 0;
  const cached = accessTokens.get(tenant.id);
  if (cached && cached.consentAt === consentAt && cached.expiresAt > Date.now() + 60_000) return { accessToken: cached.value, tenantId: tenant.microsoftTenantId };
  return refreshInFlight(`${tenant.id}:${consentAt}`, async () => {
    // Another request may have completed renewal while this request read the DB.
    const renewed = accessTokens.get(tenant.id);
    if (renewed && renewed.consentAt === consentAt && renewed.expiresAt > Date.now() + 60_000) return { accessToken: renewed.value, tenantId: tenant.microsoftTenantId };
    try {
      const refreshed = await refreshMicrosoftToken(decryptSecret(tenant.encryptedRefreshToken));
      if (refreshed.refresh_token) await db.tenant.update({ where: { id: tenant.id }, data: { encryptedRefreshToken: encryptSecret(refreshed.refresh_token), connectionStatus: "CONNECTED", lastSyncAt: new Date() } });
      accessTokens.set(tenant.id, { value: refreshed.access_token!, expiresAt: Date.now() + (refreshed.expires_in ?? 3600) * 1000, consentAt });
      return { accessToken: refreshed.access_token!, tenantId: tenant.microsoftTenantId };
    } catch {
      await db.tenant.update({ where: { id: tenant.id }, data: { connectionStatus: "NEEDS_ATTENTION", permissionStatus: "expired" } });
      return { accessToken: null, tenantId: tenant.microsoftTenantId };
    }
  });
}

const context = memoizeRequest(resolveContext);

export async function graphRequest<T>(request: NextRequest, pathOrUrl: string, options?: { cacheSeconds?: number }): Promise<GraphResult<T>> {
  const { accessToken, tenantId } = await context(request);
  if (!accessToken || !tenantId) return { ok: false, error: failure(401) };

  const url = pathOrUrl.startsWith("http") ? pathOrUrl : `${GRAPH_ROOT}${pathOrUrl}`;
  const cacheSeconds = request.nextUrl.searchParams.has("refresh") ? 0 : options?.cacheSeconds ?? 60;
  const cacheKey = `${tenantId}:${url}`;
  const cached = responseCache.get(cacheKey);
  if (cacheSeconds > 0 && cached && cached.expiresAt > Date.now()) return { ok: true, data: cached.value as T, fetchedAt: cached.fetchedAt };

  const activeRequest = inFlightRequests.get(cacheKey);
  if (activeRequest) return activeRequest as Promise<GraphResult<T>>;

  const operation = (async (): Promise<GraphResult<T>> => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" },
        cache: "no-store",
        signal: controller.signal,
      });
      const body = (await response.json().catch(() => ({}))) as { error?: { code?: string; message?: string } } & T;
      if (!response.ok) {
        const retryAfter = Number(response.headers.get("retry-after"));
        return { ok: false, error: failure(response.status, body.error?.code, body.error?.message, Number.isFinite(retryAfter) ? retryAfter : undefined) };
      }
      const fetchedAt = new Date().toISOString();
      if (cacheSeconds > 0) responseCache.set(cacheKey, { expiresAt: Date.now() + Math.min(cacheSeconds * 1000, CACHE_TTL_MS), fetchedAt, value: body });
      return { ok: true, data: body, fetchedAt };
    } catch (error) {
      return { ok: false, error: { state: "error", status: 0, code: error instanceof Error && error.name === "AbortError" ? "Timeout" : "NetworkError", message: error instanceof Error && error.name === "AbortError" ? "Microsoft Graph did not respond in time." : "Cloptyx could not reach Microsoft Graph." } };
    } finally {
      clearTimeout(timeout);
    }
  })();

  inFlightRequests.set(cacheKey, operation as Promise<GraphResult<unknown>>);
  try {
    return await operation;
  } finally {
    inFlightRequests.delete(cacheKey);
  }
}

export async function graphCollection<T>(request: NextRequest, path: string, options?: { cacheSeconds?: number }): Promise<GraphResult<GraphCollection<T>>> {
  const items: T[] = [];
  let next: string | null = path;
  let fetchedAt = new Date().toISOString();
  let page = 0;

  while (next && page < MAX_PAGES) {
    const result: GraphResult<{ value?: T[]; "@odata.nextLink"?: string }> = await graphRequest(request, next, options);
    if (!result.ok) return result;
    items.push(...(result.data.value ?? []));
    fetchedAt = result.fetchedAt;
    next = result.data["@odata.nextLink"] ?? null;
    page += 1;
  }

  return { ok: true, data: { items, count: items.length }, fetchedAt };
}

export async function graphCsvReport(request: NextRequest, path: string): Promise<GraphResult<Array<Record<string, string>>>> {
  const { accessToken, tenantId } = await context(request);
  if (!accessToken || !tenantId) return { ok: false, error: failure(401) };
  const url = path.startsWith("http") ? path : `${GRAPH_ROOT}${path}`;
  const cacheKey = `${tenantId}:csv:${url}`;
  const cached = responseCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return { ok: true, data: cached.value as Array<Record<string, string>>, fetchedAt: cached.fetchedAt };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}`, Accept: "text/csv" }, redirect: "follow", cache: "no-store", signal: controller.signal });
    if (!response.ok) { const body = await response.text(); return { ok: false, error: failure(response.status, undefined, body.slice(0, 300)) }; }
    const rows = parseCsv(await response.text());
    const fetchedAt = new Date().toISOString();
    responseCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, fetchedAt, value: rows });
    return { ok: true, data: rows, fetchedAt };
  } catch (error) {
    return { ok: false, error: { state: "error", status: 0, code: error instanceof Error && error.name === "AbortError" ? "Timeout" : "NetworkError", message: error instanceof Error && error.name === "AbortError" ? "Microsoft Graph did not respond in time." : "Cloptyx could not retrieve the Microsoft 365 usage report." } };
  } finally { clearTimeout(timeout); }
}

export function parseCsv(input: string): Array<Record<string, string>> {
  const matrix: string[][] = []; let row: string[] = []; let value = ""; let quoted = false;
  for (let index = 0; index < input.length; index += 1) { const char = input[index]; const next = input[index + 1]; if (char === '"' && quoted && next === '"') { value += '"'; index += 1; } else if (char === '"') quoted = !quoted; else if (char === "," && !quoted) { row.push(value); value = ""; } else if ((char === "\n" || char === "\r") && !quoted) { if (char === "\r" && next === "\n") index += 1; row.push(value); if (row.some(Boolean)) matrix.push(row); row = []; value = ""; } else value += char; }
  if (value || row.length) { row.push(value); matrix.push(row); }
  const headers = matrix.shift()?.map((item) => item.replace(/^\uFEFF/, "").trim()) ?? [];
  return matrix.map((cells) => Object.fromEntries(headers.map((header, index) => [header, cells[index]?.trim() ?? ""])));
}
