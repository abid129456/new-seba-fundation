import { createAuthHandlers } from "@/server/services/auth.handlers";

export const runtime = "nodejs";
export const GET = createAuthHandlers().me;
