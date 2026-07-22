import { getServerSession } from "next-auth";
import { db } from "@/lib/db";
import { authOptions } from "@/lib/auth";

export async function currentUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.authError) return null;
  return db.appUser.findUnique({ where: { id: session.user.id }, include: { tenantAccess: true } });
}
