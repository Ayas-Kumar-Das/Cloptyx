import type { NextAuthOptions } from "next-auth";
import AzureADProvider from "next-auth/providers/azure-ad";
import type { JWT } from "next-auth/jwt";
import { configureProductionAuthUrl } from "@/lib/deployment";

configureProductionAuthUrl();

function hasRealValue(value: string | undefined) {
  return Boolean(value && !value.startsWith("PASTE_"));
}

const microsoftAuthConfigured =
  hasRealValue(process.env.MICROSOFT_CLIENT_ID) &&
  hasRealValue(process.env.MICROSOFT_CLIENT_SECRET);

export const microsoftProviderId = "azure-ad";

function tenantIdFromAccessToken(accessToken: unknown) {
  if (typeof accessToken !== "string") return undefined;
  try {
    const payload = accessToken.split(".")[1];
    if (!payload) return undefined;
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { tid?: unknown };
    return typeof claims.tid === "string" ? claims.tid : undefined;
  } catch {
    return undefined;
  }
}

async function refreshAccessToken(token: JWT): Promise<JWT> {
  if (!token.refreshToken) return { ...token, authError: "RefreshTokenMissing" };
  try {
    const response = await fetch("https://login.microsoftonline.com/organizations/oauth2/v2.0/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: process.env.MICROSOFT_CLIENT_ID!,
        client_secret: process.env.MICROSOFT_CLIENT_SECRET!,
        grant_type: "refresh_token",
        refresh_token: token.refreshToken,
      }),
      cache: "no-store",
    });
    const refreshed = (await response.json()) as { access_token?: string; refresh_token?: string; expires_in?: number; error?: string };
    if (!response.ok || !refreshed.access_token) return { ...token, authError: refreshed.error ?? "RefreshAccessTokenError" };
    return { ...token, accessToken: refreshed.access_token, refreshToken: refreshed.refresh_token ?? token.refreshToken, accessTokenExpires: Date.now() + (refreshed.expires_in ?? 3600) * 1000, authError: undefined };
  } catch {
    return { ...token, authError: "RefreshAccessTokenError" };
  }
}

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/",
    error: "/",
  },
  providers: [
    ...(microsoftAuthConfigured
      ? [
          AzureADProvider({
            clientId: process.env.MICROSOFT_CLIENT_ID!,
            clientSecret: process.env.MICROSOFT_CLIENT_SECRET!,
            tenantId: process.env.MICROSOFT_TENANT_ID ?? "organizations",
            authorization: {
              params: {
                scope: [
                  "openid",
                  "profile",
                  "email",
                  "offline_access",
                  "User.Read",
                  "User.Read.All",
                  "Organization.Read.All",
                  "LicenseAssignment.Read.All",
                  "Group.Read.All",
                  "Directory.Read.All",
                  "Device.Read.All",
                  "Domain.Read.All",
                  "Application.Read.All",
                  "Sites.Read.All",
                  "Policy.Read.All",
                  "AuditLog.Read.All",
                  "Reports.Read.All",
                  "SecurityEvents.Read.All",
                  "DeviceManagementManagedDevices.Read.All",
                  "DeviceManagementConfiguration.Read.All",
                  "DeviceManagementApps.Read.All",
                ].join(" "),
              },
            },
          }),
        ]
      : []),
  ],
  callbacks: {
    async jwt({ token, account, profile, user }) {
      if (account) {
        token.authProvider = account.provider;
        token.accessToken = account.access_token;
        token.refreshToken = account.refresh_token;
        token.accessTokenExpires = account.expires_at ? account.expires_at * 1000 : Date.now() + 3600 * 1000;
        token.tenantId = (account.tenant_id as string | undefined) ?? tenantIdFromAccessToken(account.access_token);
      }

      if (profile) {
        const microsoftProfile = profile as { tid?: string };
        token.tenantId = token.tenantId ?? microsoftProfile.tid;
        token.organizationId = microsoftProfile.tid;
      }

      if (user) {
        token.name = user.name;
        token.email = user.email;
      }

      if (token.accessToken && token.accessTokenExpires && Date.now() < token.accessTokenExpires - 60_000) return token;
      if (token.authProvider === "azure-ad") return refreshAccessToken(token);
      return token;
    },
    async session({ session, token }) {
      session.tenantId = token.tenantId;
      session.organizationId = token.organizationId;
      session.authProvider = token.authProvider;
      session.authError = token.authError;

      if (session.user) {
        session.user.name = token.name;
        session.user.email = token.email;
      }

      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};
