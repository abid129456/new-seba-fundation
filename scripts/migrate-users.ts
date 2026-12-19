import "dotenv/config";
import { prisma } from "../src/lib/prisma";

async function main() {
  const users = await prisma.user.findMany({ select: { id: true, role: true, status: true, isActive: true } });
  let migrated = 0;
  for (const user of users) {
    const role = user.role === "STAFF" ? "MODERATOR" : user.role;
    const status = user.status === "SUSPENDED" ? "SUSPENDED" : user.isActive ? user.status : "INACTIVE";
    if (role !== user.role || status !== user.status) {
      await prisma.user.update({ where: { id: user.id }, data: { role, status, isActive: status !== "INACTIVE" } });
      migrated += 1;
    }
  }
  console.info(`Updated ${migrated} user record(s). No records were deleted.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Could not migrate existing user records.");
  process.exitCode = 1;
}).finally(async () => {
  await prisma.$disconnect();
});
