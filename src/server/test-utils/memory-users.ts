import type { PasswordResetToken, User } from "@prisma/client";
import type { UserListFilters, UserRepository } from "../services/auth.service";

export function createMemoryUserRepository(initialUsers: User[] = []) {
  const users = new Map(initialUsers.map((user) => [user.id, user]));
  const resetTokens = new Map<string, PasswordResetToken>();
  let nextId = 1;
  const makeId = () => String(nextId++).padStart(24, "0");

  function filtered(filters: Omit<UserListFilters, "skip" | "take">) {
    return [...users.values()].filter((user) => {
      if (filters.q && !`${user.name} ${user.email}`.toLowerCase().includes(filters.q.toLowerCase())) return false;
      if (filters.role && !(filters.role === "MODERATOR" ? user.role === "MODERATOR" || user.role === "STAFF" : user.role === filters.role)) return false;
      if (filters.status === "ACTIVE" && (user.status !== "ACTIVE" || !user.isActive)) return false;
      if (filters.status === "INACTIVE" && user.status !== "INACTIVE" && user.isActive) return false;
      if (filters.status === "SUSPENDED" && user.status !== "SUSPENDED") return false;
      return true;
    });
  }

  const repository: UserRepository = {
    findByEmail: async (email) => [...users.values()].find((user) => user.email === email) ?? null,
    findById: async (id) => users.get(id) ?? null,
    create: async (data) => {
      const now = new Date();
      const user: User = {
        id: makeId(), ...data, role: "USER", status: "ACTIVE", isActive: true,
        lastLoginAt: null, sessionVersion: 0, createdAt: now, updatedAt: now,
      };
      users.set(user.id, user);
      return user;
    },
    update: async (id, data) => {
      const user = users.get(id);
      if (!user) throw new Error("User not found");
      const updated = { ...user, ...data, updatedAt: new Date() };
      users.set(id, updated);
      return updated;
    },
    list: async (filters) => filtered(filters).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(filters.skip, filters.skip + filters.take),
    count: async (filters) => filtered(filters).length,
    createResetToken: async (data) => {
      const record: PasswordResetToken = { id: makeId(), ...data, usedAt: null, createdAt: new Date() };
      resetTokens.set(record.tokenHash, record);
      return record;
    },
    findResetToken: async (tokenHash) => resetTokens.get(tokenHash) ?? null,
    consumeResetToken: async (id, now) => {
      const record = [...resetTokens.values()].find((token) => token.id === id);
      if (!record || record.usedAt || record.expiresAt <= now) return false;
      resetTokens.set(record.tokenHash, { ...record, usedAt: now });
      return true;
    },
    countActiveSuperAdmins: async () => [...users.values()].filter((user) => user.role === "SUPER_ADMIN" && user.status === "ACTIVE" && user.isActive).length,
  };

  return { repository, users, resetTokens };
}

export function userFixture(overrides: Partial<User> = {}): User {
  return {
    id: "64c13ab08edf48a008793cac",
    email: "member@example.org",
    name: "Seba Member",
    passwordHash: "",
    role: "USER",
    status: "ACTIVE",
    isActive: true,
    lastLoginAt: null,
    sessionVersion: 0,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
    ...overrides,
  };
}
