import type { DefaultSession } from "next-auth";
import type { PlatformRole, TenantScope } from "@prisma/client";

declare module "next-auth" {
  interface Session {
    tenantId?: string;
    organizationId?: string;
    authProvider?: string;
    authError?: string;
    grantedScopes?: string[];
    rememberMe?: boolean;
    user: DefaultSession["user"] & {
      id: string;
      role: PlatformRole;
      tenantScope: TenantScope;
    };
  }

  interface User {
    role: PlatformRole;
    organizationId: string;
    tenantScope: TenantScope;
    sessionVersion: number;
    rememberMe: boolean;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    accessToken?: string;
    refreshToken?: string;
    tenantId?: string;
    organizationId?: string;
    authProvider?: string;
    accessTokenExpires?: number;
    authError?: string;
    grantedScopes?: string[];
    userId?: string;
    role?: PlatformRole;
    tenantScope?: TenantScope;
    sessionVersion?: number;
    rememberMe?: boolean;
    platformExpiresAt?: number;
  }
}
