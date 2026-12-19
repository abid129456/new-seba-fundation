import { z } from "zod";

export const userUpdateSchema = z.object({
  role: z.enum(["USER", "VOLUNTEER", "MODERATOR", "ADMIN", "SUPER_ADMIN"]).optional(),
  status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED"]).optional(),
}).strict().refine((data) => data.role !== undefined || data.status !== undefined, "Provide a role or account status to update");

export const roleUpdateSchema = z.object({ role: z.enum(["USER", "VOLUNTEER", "MODERATOR", "ADMIN", "SUPER_ADMIN"]) }).strict();
export const statusUpdateSchema = z.object({ status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED"]) }).strict();

export const managedProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  email: z.string().trim().email().max(254).optional(),
}).strict().refine((data) => data.name !== undefined || data.email !== undefined, "Provide a name or email to update");

export const userListQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
  role: z.enum(["USER", "VOLUNTEER", "MODERATOR", "ADMIN", "SUPER_ADMIN"]).optional(),
  status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED"]).optional(),
}).strict();
