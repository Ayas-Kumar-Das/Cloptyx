import { compare, hash } from "bcryptjs";
import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import AzureADProvider from "next-auth/providers/azure-ad";
import { db } from "@/lib/db";
import { clearRateLimit, rateLimit } from "@/lib/rate-limit";
import { initialLoginScopes } from "@/lib/permissions/catalog";
import { encryptSecret } from "@/lib/security/crypto";

function configured(value: string | undefined) {
  return Boolean(value && !value.startsWith("PASTE_"));
}

const microsoftConfigured = configured(process.env.MICROSOFT_CLIENT_ID) && configured(process.env.MICROSOFT_CLIENT_SECRET);
const secureCookies = process.env.NODE_ENV === "production";

export const authOptions: NextAuthOptions = {
  useSecureCookies: secureCookies,
  cookies: {
    sessionToken: {
      name: secureCookies ? "__Secure-next-auth.session-token" : "next-auth.session-token",
      options: { httpOnly: true, sameSite: "lax", path: "/", secure: secureCookies },
    },
    csrfToken: {
      name: secureCookies ? "__Host-next-auth.csrf-token" : "next-auth.csrf-token",
      options: { httpOnly: true, sameSite: "lax", path: "/", secure: secureCookies },
    },
    callbackUrl: {
      name: secureCookies ? "__Secure-next-auth.callback-url" : "next-auth.callback-url",
      options: { httpOnly: true, sameSite: "lax", path: "/", secure: secureCookies },
    },
  },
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
      authorization: { params: { scope: initialLoginScopes.join(" "), prompt: "select_account" } },
    })] : []),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider !== "azure-ad") return true;
      if (!account.access_token) return "/?error=MicrosoftTokenUnavailable";
      let email = user.email?.trim().toLowerCase();
      let displayName = user.name?.trim();
      if (!email) {
        const profileResponse = await fetch(
          "https://graph.microsoft.com/v1.0/me?$select=displayName,mail,userPrincipalName",
          { headers: { Authorization: `Bearer ${account.access_token}` }, cache: "no-store" },
        );
        const profile = await profileResponse.json() as {
          displayName?: string;
          mail?: string;
          userPrincipalName?: string;
        };
        if (!profileResponse.ok) return "/?error=MicrosoftProfileUnavailable";
        email = (profile.mail || profile.userPrincipalName)?.trim().toLowerCase();
        displayName = profile.displayName?.trim() || displayName;
      }
      if (!email) return "/?error=MicrosoftEmailUnavailable";
      user.email = email;
      user.name = displayName || email;
      const platformUser = await db.appUser.findUnique({ where: { email } });
      if (platformUser) {
        if (platformUser.status !== "ACTIVE") return "/?error=AccountInactive";
        await db.appUser.update({ where: { id: platformUser.id }, data: { lastLoginAt: new Date() } });
        return true;
      }

      const response = await fetch(
        "https://graph.microsoft.com/v1.0/organization?$select=id,displayName,countryLetterCode,tenantType,verifiedDomains",
        { headers: { Authorization: `Bearer ${account.access_token}` }, cache: "no-store" },
      );
      const payload = await response.json() as {
        value?: Array<{
          id: string;
          displayName?: string;
          countryLetterCode?: string;
          tenantType?: string;
          verifiedDomains?: Array<{ name: string; isDefault?: boolean }>;
        }>;
      };
      const microsoftOrganization = payload.value?.[0];
      if (!response.ok || !microsoftOrganization?.id) return "/?error=TenantProfileUnavailable";

      const connectedTenant = await db.tenant.findUnique({
        where: { microsoftTenantId: microsoftOrganization.id },
      });
      if (connectedTenant) return "/?error=InvitationRequired";
      if (!account.refresh_token) return "/?error=TenantTokenUnavailable";

      const refreshToken = account.refresh_token;
      const scopes = typeof account.scope === "string" ? account.scope.split(/\s+/).filter(Boolean) : [];
      const organizationName = microsoftOrganization.displayName?.trim() || "Microsoft 365 organization";
      await db.$transaction(async (tx) => {
        const organization = await tx.organization.create({ data: { name: organizationName } });
        const owner = await tx.appUser.create({
          data: {
            organizationId: organization.id,
            email,
            name: displayName || email,
            passwordHash: await hash(crypto.randomUUID(), 12),
            role: "OWNER",
            tenantScope: "ALL",
            status: "ACTIVE",
            emailVerified: new Date(),
            lastLoginAt: new Date(),
          },
        });
        const tenant = await tx.tenant.create({
          data: {
            organizationId: organization.id,
            microsoftTenantId: microsoftOrganization.id,
            displayName: organizationName,
            primaryDomain: microsoftOrganization.verifiedDomains?.find((domain) => domain.isDefault)?.name,
            tenantType: microsoftOrganization.tenantType,
            country: microsoftOrganization.countryLetterCode,
            lastConsentAt: new Date(),
            consentVersion: 0,
            grantedScopes: scopes,
            permissionStatus: "needs_attention",
            connectionStatus: "CONNECTED",
            encryptedRefreshToken: encryptSecret(refreshToken),
          },
        });
        await tx.tenantAccess.create({ data: { userId: owner.id, tenantId: tenant.id } });
      });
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
          token.authProvider = account?.provider === "azure-ad" ? "microsoft" : "credentials";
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
      session.authProvider = token.authProvider ?? "credentials";
      session.authError = token.authError;
      session.rememberMe = token.rememberMe;
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};
