import { z } from "zod";

export const passwordSchema = z.string().min(8).regex(/[A-Z]/, "Add an uppercase letter").regex(/[a-z]/, "Add a lowercase letter").regex(/\d/, "Add a number").regex(/[^A-Za-z\d]/, "Add a special character");
export const invitationSchema = z.object({
  name: z.string().trim().min(2, "Enter the recipient's full name").max(120),
  email: z.string().email().transform((value) => value.toLowerCase()),
  role: z.enum(["SUPER_ADMIN", "ADMIN", "ANALYST"]),
  tenantScope: z.enum(["ALL", "SPECIFIC"]),
  tenantIds: z.array(z.string()).default([]),
}).refine((data) => data.tenantScope === "ALL" || data.tenantIds.length > 0, { message: "Select at least one tenant", path: ["tenantIds"] });
