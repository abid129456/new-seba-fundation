import { z } from "zod";

export const passwordSchema = z.string()
  .min(12, "Use at least 12 characters")
  .max(72, "Password must fit bcrypt's 72 byte limit")
  .refine((value) => Buffer.byteLength(value, "utf8") <= 72, "Password must fit bcrypt's 72 byte limit");

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254),
  password: passwordSchema,
}).strict();

export const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(72),
}).strict();

export const profileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  email: z.string().trim().email().max(254).optional(),
}).strict().refine((data) => data.name !== undefined || data.email !== undefined, "Provide a name or email to update");

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(72),
  newPassword: passwordSchema,
}).strict();

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email().max(254),
}).strict();

export const resetPasswordSchema = z.object({
  token: z.string().min(64).max(128),
  newPassword: passwordSchema,
}).strict();
