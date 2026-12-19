import type { User } from "@prisma/client";
import type { AccountRole, StoredAccountRole } from "@/types/auth";
import { AuthError } from "./http-error";

const roleRank: Record<AccountRole, number> = {
  USER: 0,
  VOLUNTEER: 1,
  MODERATOR: 2,
  ADMIN: 3,
  SUPER_ADMIN: 4,
};

export function normalizeRole(role: StoredAccountRole): AccountRole {
  return role === "STAFF" ? "MODERATOR" : role;
}

export function roleAtLeast(role: StoredAccountRole, minimum: AccountRole): boolean {
  return roleRank[normalizeRole(role)] >= roleRank[minimum];
}

export function canManageUser(actor: User, target: User): boolean {
  const actorRole = normalizeRole(actor.role);
  const targetRole = normalizeRole(target.role);
  if (actor.id === target.id || !roleAtLeast(actorRole, "ADMIN")) return false;
  return actorRole === "SUPER_ADMIN" || roleRank[actorRole] > roleRank[targetRole];
}

export function assertCanManageUser(actor: User, target: User): void {
  if (!canManageUser(actor, target)) {
    throw new AuthError("You do not have permission to manage this account", 403, "FORBIDDEN");
  }
}

export function assertCanAssignRole(actor: User, target: User, nextRole: AccountRole): void {
  assertCanManageUser(actor, target);
  const actorRole = normalizeRole(actor.role);
  const targetRole = normalizeRole(target.role);
  if (nextRole === "SUPER_ADMIN" && actorRole !== "SUPER_ADMIN") {
    throw new AuthError("Only a super administrator can assign that role", 403, "ROLE_ESCALATION_FORBIDDEN");
  }
  if ((targetRole === "SUPER_ADMIN" || nextRole === "ADMIN") && actorRole !== "SUPER_ADMIN") {
    throw new AuthError("Only a super administrator can manage administrator roles", 403, "ROLE_ESCALATION_FORBIDDEN");
  }
}

export function assertCanSetStatus(actor: User, target: User): void {
  assertCanManageUser(actor, target);
}
