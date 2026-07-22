import type { PlatformRole, TenantScope } from "@prisma/client";

export type Capability =
  | "users:read" | "users:manage" | "invitations:manage"
  | "tenants:read" | "tenants:manage" | "assessments:run"
  | "reports:read" | "audit:read" | "permissions:manage"
  | "system:manage";

const permissions: Record<PlatformRole, ReadonlySet<Capability>> = {
  OWNER: new Set(["users:read", "users:manage", "invitations:manage", "tenants:read", "tenants:manage", "assessments:run", "reports:read", "audit:read", "permissions:manage", "system:manage"]),
  SUPER_ADMIN: new Set(["users:read", "users:manage", "invitations:manage", "tenants:read", "tenants:manage", "assessments:run", "reports:read", "audit:read", "permissions:manage"]),
  ADMIN: new Set(["users:read", "invitations:manage", "tenants:read", "tenants:manage", "assessments:run", "reports:read", "permissions:manage"]),
  ANALYST: new Set(["tenants:read", "reports:read"]),
};

export function can(role: PlatformRole, capability: Capability) {
  return permissions[role].has(capability);
}

export function canAccessTenant(user: { role: PlatformRole; tenantScope: TenantScope; tenantAccess: Array<{ tenantId: string }> }, tenantId: string) {
  return user.role === "OWNER" || user.tenantScope === "ALL" || user.tenantAccess.some((access) => access.tenantId === tenantId);
}
