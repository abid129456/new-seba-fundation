import type { AccountRole, AccountStatus } from "@/types/auth";
import { AuthService } from "./auth.service";
import { requireAdmin, requireSession } from "../middleware/auth";
import { managedProfileSchema, roleUpdateSchema, statusUpdateSchema, userListQuerySchema } from "../validations/users";
import { AuthError, errorResponse, readJson } from "../utils/http-error";
import { rateLimitResponse, sameOriginFailure } from "../utils/request-security";

function safe(request: Request, handler: () => Promise<Response>) {
  return async () => {
    const startedAt = Date.now();
    try {
      const response = await handler();
      console.info(`${request.method} ${new URL(request.url).pathname} ${response.status} ${Date.now() - startedAt}ms`);
      return response;
    } catch (error) {
      const response = errorResponse(error);
      console.info(`${request.method} ${new URL(request.url).pathname} ${response.status} ${Date.now() - startedAt}ms`);
      return response;
    }
  };
}

function mutation(request: Request, name: string, handler: () => Promise<Response>) {
  const originError = sameOriginFailure(request);
  if (originError) return Promise.resolve(originError);
  const limited = rateLimitResponse(request, name, { limit: 30, windowMs: 15 * 60 * 1000 });
  if (limited) return Promise.resolve(limited);
  return safe(request, handler)();
}

function validId(id: string) {
  if (!/^[a-f\d]{24}$/i.test(id)) throw new AuthError("Invalid user id", 400, "INVALID_USER_ID");
}

export function createUsersHandlers(service = new AuthService()) {
  const listUsers = (request: Request) => safe(request, async () => {
    await requireAdmin(request, service);
    const url = new URL(request.url);
    const parsed = userListQuerySchema.safeParse({
      q: url.searchParams.get("q") ?? undefined,
      page: url.searchParams.get("page") ?? undefined,
      pageSize: url.searchParams.get("pageSize") ?? undefined,
      role: url.searchParams.get("role") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
    });
    if (!parsed.success) throw new AuthError(parsed.error.issues[0]?.message ?? "Invalid user filters", 400, "VALIDATION_ERROR");
    return Response.json(await service.listUsers(parsed.data));
  })();

  const getMe = (request: Request) => safe(request, async () => {
    const user = await requireSession(request, service);
    return Response.json({ user: await service.getUser(user.id) });
  })();

  const updateMe = (request: Request) => mutation(request, "update-my-user", async () => {
    const user = await requireSession(request, service);
    const parsed = managedProfileSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new AuthError(parsed.error.issues[0]?.message ?? "Invalid profile details", 400, "VALIDATION_ERROR");
    return Response.json({ user: await service.updateOwnProfile(user.id, parsed.data) });
  });

  const getUser = (request: Request, id: string) => safe(request, async () => {
    validId(id);
    const actor = await requireAdmin(request, service);
    return Response.json({ user: await service.getManagedUser(id, actor) });
  })();

  const updateUser = (request: Request, id: string) => mutation(request, "manage-user-profile", async () => {
    validId(id);
    const actor = await requireAdmin(request, service);
    const parsed = managedProfileSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new AuthError(parsed.error.issues[0]?.message ?? "Invalid user profile", 400, "VALIDATION_ERROR");
    return Response.json({ user: await service.updateManagedProfile(id, parsed.data, actor) });
  });

  const updateRole = (request: Request, id: string) => mutation(request, "manage-user-role", async () => {
    validId(id);
    const actor = await requireAdmin(request, service);
    const parsed = roleUpdateSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new AuthError(parsed.error.issues[0]?.message ?? "Invalid role", 400, "VALIDATION_ERROR");
    return Response.json({ user: await service.updateUserRole(id, parsed.data.role as AccountRole, actor) });
  });

  const updateStatus = (request: Request, id: string) => mutation(request, "manage-user-status", async () => {
    validId(id);
    const actor = await requireAdmin(request, service);
    const parsed = statusUpdateSchema.safeParse(await readJson(request));
    if (!parsed.success) throw new AuthError(parsed.error.issues[0]?.message ?? "Invalid status", 400, "VALIDATION_ERROR");
    return Response.json({ user: await service.updateUserStatus(id, parsed.data.status as AccountStatus, actor) });
  });

  return { listUsers, getMe, updateMe, getUser, updateUser, updateRole, updateStatus };
}
