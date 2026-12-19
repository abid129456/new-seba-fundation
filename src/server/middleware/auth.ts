import type { User } from "@prisma/client";
import { verifyAccessToken } from "../lib/auth";
import { AuthError } from "../utils/http-error";
import { roleAtLeast } from "../utils/authorization";
import { AuthService } from "../services/auth.service";

export const SESSION_COOKIE = "seba_session";

export function readSessionCookie(request: Request): string | undefined {
  const cookieHeader = request.headers.get("cookie");
  if (!cookieHeader) return undefined;
  for (const pair of cookieHeader.split(";")) {
    const separator = pair.indexOf("=");
    if (separator < 0 || pair.slice(0, separator).trim() !== SESSION_COOKIE) continue;
    try { return decodeURIComponent(pair.slice(separator + 1).trim()); } catch { return undefined; }
  }
  return undefined;
}

export async function requireSession(request: Request, service: AuthService = new AuthService()): Promise<User> {
  const token = readSessionCookie(request);
  if (!token) throw new AuthError("Authentication required", 401, "AUTH_REQUIRED");
  let payload;
  try { payload = verifyAccessToken(token); } catch {
    throw new AuthError("Authentication required", 401, "AUTH_REQUIRED");
  }
  const user = await service.getActiveUser(payload.sub);
  if (user.sessionVersion !== payload.sv) throw new AuthError("Your session has expired. Please sign in again.", 401, "SESSION_INVALID");
  return user;
}

export async function requireAdmin(request: Request, service: AuthService = new AuthService()): Promise<User> {
  const user = await requireSession(request, service);
  if (!roleAtLeast(user.role, "ADMIN")) throw new AuthError("Administrator access required", 403, "FORBIDDEN");
  return user;
}
