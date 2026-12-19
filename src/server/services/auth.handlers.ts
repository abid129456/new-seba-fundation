import { AuthService, toPublicUser } from "./auth.service";
import { requireSession, SESSION_COOKIE } from "../middleware/auth";
import { changePasswordSchema, forgotPasswordSchema, loginSchema, profileSchema, registerSchema, resetPasswordSchema } from "../validations/auth";
import { errorResponse, readJson, AuthError } from "../utils/http-error";
import { env } from "../env";
import { rateLimitResponse, sameOriginFailure } from "../utils/request-security";
import { isResetEmailConfigured, sendPasswordResetEmail } from "./email.service";

type ResetEmailService = {
  enabled: boolean;
  send: (email: string, resetUrl: string) => Promise<void>;
};

function safe(handler: (request: Request) => Promise<Response>) {
  return async (request: Request): Promise<Response> => {
    const startedAt = Date.now();
    try {
      const response = await handler(request);
      console.info(`${request.method} ${new URL(request.url).pathname} ${response.status} ${Date.now() - startedAt}ms`);
      return response;
    } catch (error) {
      const response = errorResponse(error);
      console.info(`${request.method} ${new URL(request.url).pathname} ${response.status} ${Date.now() - startedAt}ms`);
      return response;
    }
  };
}

function guarded(
  name: string,
  policy: { limit: number; windowMs: number },
  handler: (request: Request) => Promise<Response>,
) {
  const execute = safe(handler);
  return async (request: Request) => {
    const originError = sameOriginFailure(request);
    if (originError) return originError;
    const limited = rateLimitResponse(request, name, policy);
    if (limited) return limited;
    return execute(request);
  };
}

function validationError(result: { success: false; error: { issues: Array<{ message: string }> } }, fallback: string) {
  return new AuthError(result.error.issues[0]?.message ?? fallback, 400, "VALIDATION_ERROR");
}

function cookieMaxAge(): number {
  const match = /^(\d+)(s|m|h|d)$/.exec(env.JWT_EXPIRES);
  if (!match) return 7 * 24 * 60 * 60;
  const value = Number(match[1]);
  const factor = match[2] === "d" ? 86400 : match[2] === "h" ? 3600 : match[2] === "m" ? 60 : 1;
  return value * factor;
}

function withSessionCookie(response: Response, token: string): Response {
  const attributes = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    "HttpOnly",
    "Path=/",
    "SameSite=Lax",
    `Max-Age=${cookieMaxAge()}`,
  ];
  if (env.NODE_ENV === "production") attributes.push("Secure");
  response.headers.append("Set-Cookie", attributes.join("; "));
  const legacy = [`${SESSION_COOKIE}=`, "HttpOnly", "Path=/api", "SameSite=Lax", "Max-Age=0"];
  if (env.NODE_ENV === "production") legacy.push("Secure");
  response.headers.append("Set-Cookie", legacy.join("; "));
  return response;
}

function clearedSessionCookie(response: Response): Response {
  const attributes = [`${SESSION_COOKIE}=`, "HttpOnly", "Path=/", "SameSite=Lax", "Max-Age=0"];
  if (env.NODE_ENV === "production") attributes.push("Secure");
  response.headers.append("Set-Cookie", attributes.join("; "));
  const legacy = [`${SESSION_COOKIE}=`, "HttpOnly", "Path=/api", "SameSite=Lax", "Max-Age=0"];
  if (env.NODE_ENV === "production") legacy.push("Secure");
  response.headers.append("Set-Cookie", legacy.join("; "));
  return response;
}

export function createAuthHandlers(
  service = new AuthService(),
  resetEmail: ResetEmailService = { enabled: isResetEmailConfigured(), send: sendPasswordResetEmail },
) {
  const register = guarded("register", { limit: 5, windowMs: 60 * 60 * 1000 }, async (request) => {
    const parsed = registerSchema.safeParse(await readJson(request));
    if (!parsed.success) throw validationError(parsed, "Invalid registration details");
    const result = await service.register(parsed.data);
    return withSessionCookie(Response.json({ user: result.user }, { status: 201 }), result.token);
  });

  const login = guarded("login", { limit: 10, windowMs: 15 * 60 * 1000 }, async (request) => {
    const parsed = loginSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new AuthError("Enter a valid email and password", 400, "VALIDATION_ERROR");
    const result = await service.login(parsed.data);
    return withSessionCookie(Response.json({ user: result.user }), result.token);
  });

  const logout = guarded("logout", { limit: 30, windowMs: 60 * 1000 }, async (request) => {
    try {
      const user = await requireSession(request, service);
      await service.revokeSessions(user.id);
    } catch {
      // Clear stale or invalid cookies as well; no account details are disclosed by logout.
    }
    return clearedSessionCookie(new Response(null, { status: 204 }));
  });

  const me = safe(async (request) => {
    const user = await requireSession(request, service);
    return Response.json({ user: toPublicUser(user) });
  });

  const updateProfile = guarded("profile", { limit: 20, windowMs: 15 * 60 * 1000 }, async (request) => {
    const user = await requireSession(request, service);
    const parsed = profileSchema.safeParse(await readJson(request));
    if (!parsed.success) throw validationError(parsed, "Invalid profile details");
    return Response.json({ user: await service.updateOwnProfile(user.id, parsed.data) });
  });

  const changePassword = guarded("password-change", { limit: 10, windowMs: 15 * 60 * 1000 }, async (request) => {
    const user = await requireSession(request, service);
    const parsed = changePasswordSchema.safeParse(await readJson(request));
    if (!parsed.success) throw validationError(parsed, "Invalid password details");
    const result = await service.changePassword(user.id, parsed.data.currentPassword, parsed.data.newPassword);
    return withSessionCookie(Response.json({ user: result.user }), result.token);
  });

  const forgotPassword = guarded("password-reset-request", { limit: 5, windowMs: 60 * 60 * 1000 }, async (request) => {
    const parsed = forgotPasswordSchema.safeParse(await readJson(request));
    if (!parsed.success) throw validationError(parsed, "Enter a valid email address");
    if (!resetEmail.enabled) throw new AuthError("Password reset email is not configured. Contact Seba Foundation for help.", 503, "RESET_EMAIL_UNAVAILABLE");
    const reset = await service.createPasswordReset(parsed.data.email);
    if (reset) {
      const url = new URL("/reset-password", env.NEXT_PUBLIC_APP_URL);
      url.searchParams.set("token", reset.token);
      try {
        await resetEmail.send(reset.email, url.toString());
      } catch (error) {
        console.error("Password reset email delivery failed", error instanceof Error ? error.message : "unknown error");
      }
    }
    return Response.json({ message: "If this email belongs to an active account and delivery is available, a reset link will arrive shortly." }, { status: 202 });
  });

  const resetPassword = guarded("password-reset", { limit: 10, windowMs: 60 * 60 * 1000 }, async (request) => {
    const parsed = resetPasswordSchema.safeParse(await readJson(request));
    if (!parsed.success) throw validationError(parsed, "Invalid password reset details");
    await service.resetPassword(parsed.data.token, parsed.data.newPassword);
    return Response.json({ message: "Password reset. Sign in with your new password." });
  });

  return { register, login, logout, me, updateProfile, changePassword, forgotPassword, resetPassword };
}
