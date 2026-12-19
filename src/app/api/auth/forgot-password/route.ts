import { createAuthHandlers } from "@/server/services/auth.handlers";

export const runtime = "nodejs";
export const POST = createAuthHandlers().forgotPassword;
