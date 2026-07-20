import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    tenantId?: string;
    organizationId?: string;
    authProvider?: string;
    authError?: string;
    grantedScopes?: string[];
    user: DefaultSession["user"] & {
      id?: string;
    };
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
  }
}
