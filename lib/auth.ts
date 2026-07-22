import { compare } from "bcryptjs";
import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { db } from "@/lib/db";
import { clearRateLimit, rateLimit } from "@/lib/rate-limit";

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
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.userId = user.id;
        token.role = user.role;
        token.organizationId = user.organizationId;
        token.tenantScope = user.tenantScope;
        token.sessionVersion = user.sessionVersion;
        token.rememberMe = user.rememberMe;
        token.platformExpiresAt = Date.now() + (user.rememberMe ? 30 * 24 * 60 * 60_000 : 8 * 60 * 60_000);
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
