import { createHash, randomBytes } from "node:crypto";
import { Prisma, type PasswordResetToken, type User } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { AccountRole, AccountStatus } from "@/types/auth";
import { createAccessToken, hashPassword, verifyPassword } from "../lib/auth";
import { env } from "../env";
import { assertCanAssignRole, assertCanManageUser, assertCanSetStatus, normalizeRole } from "../utils/authorization";
import { AuthError } from "../utils/http-error";

export type PublicUser = Omit<Pick<User, "id" | "email" | "name" | "role" | "status" | "isActive" | "createdAt" | "updatedAt" | "lastLoginAt">, "role" | "status" | "isActive"> & {
  role: AccountRole;
  status: AccountStatus;
  isActive: boolean;
};

export type UserListFilters = {
  q?: string;
  role?: AccountRole;
  status?: AccountStatus;
  skip: number;
  take: number;
};

export type UserRepository = {
  findByEmail(email: string): Promise<User | null>;
  findById(id: string): Promise<User | null>;
  create(data: Pick<User, "email" | "name" | "passwordHash">): Promise<User>;
  update(id: string, data: Partial<Pick<User, "email" | "name" | "passwordHash" | "role" | "status" | "isActive" | "lastLoginAt" | "sessionVersion">>): Promise<User>;
  list(filters: UserListFilters): Promise<User[]>;
  count(filters: Omit<UserListFilters, "skip" | "take">): Promise<number>;
  createResetToken(data: Pick<PasswordResetToken, "userId" | "tokenHash" | "expiresAt">): Promise<PasswordResetToken>;
  findResetToken(tokenHash: string): Promise<PasswordResetToken | null>;
  consumeResetToken(id: string, now: Date): Promise<boolean>;
  countActiveSuperAdmins(): Promise<number>;
};

function userWhere(filters: Omit<UserListFilters, "skip" | "take">): Prisma.UserWhereInput {
  const clauses: Prisma.UserWhereInput[] = [];
  if (filters.q) {
    clauses.push({ OR: [
      { name: { contains: filters.q } },
      { email: { contains: filters.q } },
    ] });
  }
  if (filters.role) {
    clauses.push(filters.role === "MODERATOR"
      ? { role: { in: ["MODERATOR", "STAFF"] } }
      : { role: filters.role });
  }
  if (filters.status === "ACTIVE") clauses.push({ status: "ACTIVE", isActive: true });
  if (filters.status === "INACTIVE") clauses.push({ OR: [{ status: "INACTIVE" }, { isActive: false }] });
  if (filters.status === "SUSPENDED") clauses.push({ status: "SUSPENDED" });
  return clauses.length ? { AND: clauses } : {};
}

export const prismaUserRepository: UserRepository = {
  findByEmail: (email) => prisma.user.findUnique({ where: { email } }),
  findById: (id) => prisma.user.findUnique({ where: { id } }),
  create: (data) => prisma.user.create({ data }),
  update: (id, data) => prisma.user.update({ where: { id }, data }),
  list: (filters) => prisma.user.findMany({
    where: userWhere(filters),
    orderBy: { createdAt: "desc" },
    skip: filters.skip,
    take: filters.take,
  }),
  count: (filters) => prisma.user.count({ where: userWhere(filters) }),
  createResetToken: (data) => prisma.passwordResetToken.create({ data }),
  findResetToken: (tokenHash) => prisma.passwordResetToken.findUnique({ where: { tokenHash } }),
  consumeResetToken: async (id, now) => {
    const result = await prisma.passwordResetToken.updateMany({
      where: { id, usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
    return result.count === 1;
  },
  countActiveSuperAdmins: () => prisma.user.count({ where: { role: "SUPER_ADMIN", status: "ACTIVE", isActive: true } }),
};

export function accountStatus(user: Pick<User, "status" | "isActive">): AccountStatus {
  if (user.status === "SUSPENDED") return "SUSPENDED";
  if (!user.isActive) return "INACTIVE";
  return user.status;
}

export function toPublicUser(user: User): PublicUser {
  const { passwordHash: _passwordHash, role, status: _status, isActive: _isActive, ...safeUser } = user;
  const currentStatus = accountStatus(user);
  return {
    ...safeUser,
    role: normalizeRole(role),
    status: currentStatus,
    isActive: currentStatus === "ACTIVE",
  };
}

export class AuthService {
  constructor(private readonly users: UserRepository = prismaUserRepository) {}

  async register(input: { email: string; name: string; password: string }) {
    const email = input.email.trim().toLowerCase();
    if (await this.users.findByEmail(email)) throw new AuthError("An account with this email already exists", 409, "EMAIL_IN_USE");
    try {
      const user = await this.users.create({ email, name: input.name.trim(), passwordHash: await hashPassword(input.password) });
      return { user: toPublicUser(user), token: createAccessToken(user.id, user.sessionVersion) };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new AuthError("An account with this email already exists", 409, "EMAIL_IN_USE");
      }
      throw error;
    }
  }

  async login(input: { email: string; password: string }) {
    const user = await this.users.findByEmail(input.email.trim().toLowerCase());
    if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
      throw new AuthError("Email or password is incorrect", 401, "INVALID_CREDENTIALS");
    }
    const status = accountStatus(user);
    if (status === "INACTIVE") throw new AuthError("This account is inactive. Contact Seba Foundation for help.", 403, "ACCOUNT_INACTIVE");
    if (status === "SUSPENDED") throw new AuthError("This account is suspended. Contact Seba Foundation for help.", 403, "ACCOUNT_SUSPENDED");
    const updated = await this.users.update(user.id, { lastLoginAt: new Date() });
    return { user: toPublicUser(updated), token: createAccessToken(user.id, updated.sessionVersion) };
  }

  async getActiveUser(id: string) {
    const user = await this.users.findById(id);
    if (!user) throw new AuthError("Your session is no longer valid", 401, "SESSION_INVALID");
    const status = accountStatus(user);
    if (status === "INACTIVE") throw new AuthError("This account is inactive", 401, "ACCOUNT_INACTIVE");
    if (status === "SUSPENDED") throw new AuthError("This account is suspended", 401, "ACCOUNT_SUSPENDED");
    return user;
  }

  async getUser(id: string) {
    const user = await this.users.findById(id);
    if (!user) throw new AuthError("User not found", 404, "USER_NOT_FOUND");
    return toPublicUser(user);
  }

  async getManagedUser(id: string, actor: User) {
    const user = await this.users.findById(id);
    if (!user) throw new AuthError("User not found", 404, "USER_NOT_FOUND");
    if (actor.id !== user.id) assertCanManageUser(actor, user);
    return toPublicUser(user);
  }

  async updateOwnProfile(id: string, input: { name?: string; email?: string }) {
    return this.updateProfile(id, input);
  }

  async updateManagedProfile(id: string, input: { name?: string; email?: string }, actor: User) {
    const target = await this.users.findById(id);
    if (!target) throw new AuthError("User not found", 404, "USER_NOT_FOUND");
    assertCanManageUser(actor, target);
    return this.updateProfile(id, input);
  }

  private async updateProfile(id: string, input: { name?: string; email?: string }) {
    const email = input.email?.trim().toLowerCase();
    if (email) {
      const existing = await this.users.findByEmail(email);
      if (existing && existing.id !== id) throw new AuthError("An account with this email already exists", 409, "EMAIL_IN_USE");
    }
    try {
      const updated = await this.users.update(id, { ...input, ...(input.name ? { name: input.name.trim() } : {}), ...(email ? { email } : {}) });
      return toPublicUser(updated);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new AuthError("An account with this email already exists", 409, "EMAIL_IN_USE");
      }
      throw error;
    }
  }

  async changePassword(id: string, currentPassword: string, newPassword: string) {
    const user = await this.getActiveUser(id);
    if (!(await verifyPassword(currentPassword, user.passwordHash))) {
      throw new AuthError("Your current password is incorrect", 400, "CURRENT_PASSWORD_INCORRECT");
    }
    const updated = await this.users.update(id, {
      passwordHash: await hashPassword(newPassword),
      sessionVersion: user.sessionVersion + 1,
    });
    return { user: toPublicUser(updated), token: createAccessToken(updated.id, updated.sessionVersion) };
  }

  async revokeSessions(id: string) {
    const user = await this.users.findById(id);
    if (!user) return;
    await this.users.update(id, { sessionVersion: user.sessionVersion + 1 });
  }

  async createPasswordReset(emailAddress: string) {
    const user = await this.users.findByEmail(emailAddress.trim().toLowerCase());
    if (!user || accountStatus(user) !== "ACTIVE") return null;
    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    await this.users.createResetToken({ userId: user.id, tokenHash, expiresAt });
    return { email: user.email, token };
  }

  async resetPassword(token: string, newPassword: string) {
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const reset = await this.users.findResetToken(tokenHash);
    const now = new Date();
    if (!reset || reset.usedAt || reset.expiresAt <= now) {
      throw new AuthError("This password reset link is invalid or expired", 400, "INVALID_RESET_TOKEN");
    }
    const user = await this.users.findById(reset.userId);
    if (!user || accountStatus(user) !== "ACTIVE") {
      throw new AuthError("This password reset link is invalid or expired", 400, "INVALID_RESET_TOKEN");
    }
    if (!(await this.users.consumeResetToken(reset.id, now))) {
      throw new AuthError("This password reset link is invalid or expired", 400, "INVALID_RESET_TOKEN");
    }
    const updated = await this.users.update(user.id, {
      passwordHash: await hashPassword(newPassword),
      sessionVersion: user.sessionVersion + 1,
    });
    return toPublicUser(updated);
  }

  async listUsers(filters: Omit<UserListFilters, "skip" | "take"> & { page: number; pageSize: number }) {
    const { page, pageSize, ...query } = filters;
    const params = { ...query, skip: (page - 1) * pageSize, take: pageSize };
    const [users, total] = await Promise.all([this.users.list(params), this.users.count(query)]);
    return {
      users: users.map(toPublicUser),
      total,
      page,
      pageSize,
      pageCount: Math.ceil(total / pageSize),
    };
  }

  async updateUserRole(id: string, role: AccountRole, actor: User) {
    const target = await this.users.findById(id);
    if (!target) throw new AuthError("User not found", 404, "USER_NOT_FOUND");
    assertCanAssignRole(actor, target, role);
    if (normalizeRole(target.role) === "SUPER_ADMIN" && role !== "SUPER_ADMIN" && await this.users.countActiveSuperAdmins() <= 1) {
      throw new AuthError("At least one active super administrator must remain", 409, "LAST_SUPER_ADMIN");
    }
    return toPublicUser(await this.users.update(id, { role, sessionVersion: target.sessionVersion + 1 }));
  }

  async updateUserStatus(id: string, status: AccountStatus, actor: User) {
    const target = await this.users.findById(id);
    if (!target) throw new AuthError("User not found", 404, "USER_NOT_FOUND");
    assertCanSetStatus(actor, target);
    if (normalizeRole(target.role) === "SUPER_ADMIN" && status !== "ACTIVE" && await this.users.countActiveSuperAdmins() <= 1) {
      throw new AuthError("At least one active super administrator must remain", 409, "LAST_SUPER_ADMIN");
    }
    return toPublicUser(await this.users.update(id, {
      status,
      isActive: status !== "INACTIVE",
      sessionVersion: target.sessionVersion + 1,
    }));
  }
}
