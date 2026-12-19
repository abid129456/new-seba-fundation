import { createUsersHandlers } from "@/server/services/users.handlers";

export const runtime = "nodejs";
export const GET = createUsersHandlers().getMe;
export const PATCH = createUsersHandlers().updateMe;
