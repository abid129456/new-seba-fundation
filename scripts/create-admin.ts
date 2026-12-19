import "dotenv/config";
import { z } from "zod";
import { prisma } from "../src/lib/prisma";
import { hashPassword } from "../src/server/lib/auth";

const inputSchema = z.object({
  ADMIN_NAME: z.string().trim().min(2).max(80),
  ADMIN_EMAIL: z.string().trim().email().max(254),
  ADMIN_PASSWORD: z.string().min(12).max(72).refine((value) => Buffer.byteLength(value, "utf8") <= 72),
});

async function main() {
  const parsed = inputSchema.safeParse(process.env);
  if (!parsed.success) throw new Error("Set ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD (12-72 UTF-8 bytes) in the environment.");
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = parsed.data;
  const email = ADMIN_EMAIL.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new Error("That email already has an account. This command only creates a new administrator and will not modify existing accounts.");
  await prisma.user.create({
    data: { name: ADMIN_NAME, email, passwordHash: await hashPassword(ADMIN_PASSWORD), role: "SUPER_ADMIN", status: "ACTIVE", isActive: true },
  });
  console.info(`Administrator account created for ${email}.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Could not create administrator account.");
  process.exitCode = 1;
}).finally(async () => {
  await prisma.$disconnect();
});
