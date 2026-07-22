import { compare } from "bcryptjs";
import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import AzureADProvider from "next-auth/providers/azure-ad";
import { db } from "@/lib/db";
import { clearRateLimit, rateLimit } from "@/lib/rate-limit";
import { fullConsentScopes, consentVersion } from "@/lib/permissions/catalog";
import { encryptSecret } from "@/lib/security/crypto";

function configured(value: string | undefined) {
  return Boolean(value && !value.startsWith("PASTE_"));
}

const microsoftConfigured = configured(process.env.MICROSOFT_CLIENT_ID) && configured(process.env.MICROSOFT_CLIENT_SECRET);

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  jwt: { maxAge: 30 * 24 * 60 * 60 },
  pages: { signIn: "/", error: "/" },
  providers: [
    CredentialsProvider({
      name: "Cloptyx",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        rememberMe: { label: "Remember me", type: "text" },
      },
      async authorize(credentials, request) {
        const email = credentials?.email?.trim().toLowerCase();
        const password = credentials?.password ?? "";
        if (!email || !password) return null;
        const ip = request.headers?.["x-forwarded-for"]?.split(",")[0]?.trim() ?? "unknown";
        const key = `login:${ip}:${email}`;
        if (!rateLimit(key).allowed) throw new Error("TooManyAttempts");
        const user = await db.appUser.findUnique({ where: { email } });
        if (!user || user.status !== "ACTIVE" || !(await compare(password, user.passwordHash))) return null;
        clearRateLimit(key);
        await db.appUser.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
        return { id: user.id, email: user.email, name: user.name, role: user.role, organizationId: user.organizationId, tenantScope: user.tenantScope, sessionVersion: user.sessionVersion, rememberMe: credentials?.rememberMe === "true" };
      },
    }),
    ...(microsoftConfigured ? [AzureADProvider({
      clientId: process.env.MICROSOFT_CLIENT_ID!,
      clientSecret: process.env.MICROSOFT_CLIENT_SECRET!,
      tenantId: process.env.MICROSOFT_TENANT_ID ?? "organizations",
      authorization: { params: { scope: fullConsentScopes.join(" ") } },
    })] : []),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider !== "azure-ad") return true;
      const email = user.email?.trim().toLowerCase();
      if (!email || !account.access_token) return false;
      const platformUser = await db.appUser.findUnique({ where: { email } });
      if (!platformUser || platformUser.status !== "ACTIVE") return false;
      const response = await fetch("https://graph.microsoft.com/v1.0/organization?$select=id,displayName,countryLetterCode,tenantType,verifiedDomains", { headers: { Authorization: `Bearer ${account.access_token}` }, cache: "no-store" });
      const payload = await response.json() as { value?: Array<{ id: string; displayName?: string; countryLetterCode?: string; tenantType?: string; verifiedDomains?: Array<{ name: string; isDefault?: boolean }> }> };
      const organization = payload.value?.[0];
      if (!response.ok || !organization?.id) return false;
      const existing = await db.tenant.findUnique({ where: { microsoftTenantId: organization.id } });
      if (!existing && !account.refresh_token) return false;
      const scopes = typeof account.scope === "string" ? account.scope.split(/\s+/).filter(Boolean) : [];
      const tokenUpdate = account.refresh_token ? { encryptedRefreshToken: encryptSecret(account.refresh_token) } : {};
      const tenant = await db.tenant.upsert({
        where: { microsoftTenantId: organization.id },
        update: { displayName: organization.displayName ?? organization.id, primaryDomain: organization.verifiedDomains?.find((domain) => domain.isDefault)?.name, tenantType: organization.tenantType, country: organization.countryLetterCode, lastConsentAt: new Date(), consentVersion, grantedScopes: scopes, permissionStatus: "granted", connectionStatus: "CONNECTED", ...tokenUpdate },
        create: { organizationId: platformUser.organizationId, microsoftTenantId: organization.id, displayName: organization.displayName ?? organization.id, primaryDomain: organization.verifiedDomains?.find((domain) => domain.isDefault)?.name, tenantType: organization.tenantType, country: organization.countryLetterCode, lastConsentAt: new Date(), consentVersion, grantedScopes: scopes, permissionStatus: "granted", connectionStatus: "CONNECTED", encryptedRefreshToken: encryptSecret(account.refresh_token!) },
      });
      await db.consentHistory.create({ data: { tenantId: tenant.id, userId: platformUser.id, version: consentVersion, scopes, status: "granted" } });
      return true;
    },
    async jwt({ token, user, account }) {
      if (user) {
        const platformUser = account?.provider === "azure-ad" && user.email
          ? await db.appUser.findUnique({ where: { email: user.email.toLowerCase() } })
          : user;
        if (platformUser) {
          token.userId = platformUser.id;
          token.role = platformUser.role;
          token.organizationId = platformUser.organizationId;
          token.tenantScope = platformUser.tenantScope;
          token.sessionVersion = platformUser.sessionVersion;
          token.rememberMe = account?.provider === "azure-ad" ? false : user.rememberMe;
          token.platformExpiresAt = Date.now() + (token.rememberMe ? 30 * 24 * 60 * 60_000 : 8 * 60 * 60_000);
        }
      }
      if (!token.userId) return token;
      if (token.platformExpiresAt && Date.now() >= token.platformExpiresAt) return { ...token, authError: "SessionExpired" };
      const current = await db.appUser.findUnique({ where: { id: token.userId }, select: { status: true, sessionVersion: true, role: true, tenantScope: true } });
      if (!current || current.status !== "ACTIVE" || current.sessionVersion !== token.sessionVersion) token.authError = "SessionRevoked";
      else { token.role = current.role; token.tenantScope = current.tenantScope; token.authError = undefined; }
      return token;
    },
    async session({ session, token }) {
      session.user.id = token.userId ?? "";
      session.user.role = token.role ?? "ANALYST";
      session.user.tenantScope = token.tenantScope ?? "SPECIFIC";
      session.organizationId = token.organizationId;
      session.authProvider = "credentials";
      session.authError = token.authError;
      session.rememberMe = token.rememberMe;
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};
