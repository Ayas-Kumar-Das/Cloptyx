import { PrismaClient, PlatformRole, TenantScope, UserStatus } from "@prisma/client";
import { hash } from "bcryptjs";

const db = new PrismaClient();
const email = process.env.CLOPTYX_OWNER_EMAIL?.trim().toLowerCase();
const password = process.env.CLOPTYX_OWNER_PASSWORD;
const name = process.env.CLOPTYX_OWNER_NAME?.trim() || "Cloptyx Owner";

if (!email || !password) throw new Error("Set CLOPTYX_OWNER_EMAIL and CLOPTYX_OWNER_PASSWORD before running db:seed");
if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/.test(password)) throw new Error("Owner password does not meet Cloptyx password requirements");

const existingOwner = await db.appUser.findFirst({ where: { role: PlatformRole.OWNER } });
if (existingOwner && existingOwner.email !== email) throw new Error("Cloptyx already has an Owner");

const organization = await db.organization.upsert({ where: { id: "cloptyx" }, update: {}, create: { id: "cloptyx", name: "Cloptyx" } });
await db.appUser.upsert({
  where: { email },
  update: { name, passwordHash: await hash(password, 12), status: UserStatus.ACTIVE, emailVerified: new Date() },
  create: { organizationId: organization.id, email, name, passwordHash: await hash(password, 12), role: PlatformRole.OWNER, tenantScope: TenantScope.ALL, status: UserStatus.ACTIVE, emailVerified: new Date() },
});
console.log(`Owner ready: ${email}`);
await db.$disconnect();
