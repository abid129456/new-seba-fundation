import { createUsersHandlers } from "@/server/services/users.handlers";

export const runtime = "nodejs";
export const GET = createUsersHandlers().listUsers;
