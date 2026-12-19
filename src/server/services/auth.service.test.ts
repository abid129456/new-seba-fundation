import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { hashPassword, verifyAccessToken } from "../lib/auth";
import { AuthService, toPublicUser } from "./auth.service";
import { AuthError } from "../utils/http-error";
import { createMemoryUserRepository, userFixture } from "../test-utils/memory-users";

test("registration normalizes email, assigns USER, and rejects duplicate email", async () => {
  const { repository } = createMemoryUserRepository();
  const service = new AuthService(repository);
  const result = await service.register({ name: " Seba Member ", email: " Member@Example.org ", password: "a-secure-test-password" });
  assert.equal(result.user.email, "member@example.org");
  assert.equal(result.user.name, "Seba Member");
  assert.equal(result.user.role, "USER");
  assert.equal("passwordHash" in result.user, false);
  await assert.rejects(service.register({ name: "Again", email: "MEMBER@example.org", password: "a-secure-test-password" }), (error: unknown) => error instanceof AuthError && error.code === "EMAIL_IN_USE");
});

test("legacy STAFF and isActive records are mapped to the new role and status model", () => {
  const legacy = userFixture({ role: "STAFF", isActive: false });
  const result = toPublicUser(legacy);
  assert.equal(result.role, "MODERATOR");
  assert.equal(result.status, "INACTIVE");
  assert.equal(result.isActive, false);
});

test("login accepts a valid password, updates last-login, and rejects an incorrect password", async () => {
  const member = userFixture({ passwordHash: await hashPassword("a-secure-test-password") });
  const { repository } = createMemoryUserRepository([member]);
  const service = new AuthService(repository);
  const result = await service.login({ email: member.email, password: "a-secure-test-password" });
  assert.equal(result.user.email, member.email);
  assert.equal(result.user.lastLoginAt instanceof Date, true);
  assert.equal(verifyAccessToken(result.token).sub, member.id);
  await assert.rejects(service.login({ email: member.email, password: "incorrect-password" }), (error: unknown) => error instanceof AuthError && error.code === "INVALID_CREDENTIALS");
});

test("inactive and suspended accounts receive distinct login errors", async () => {
  const passwordHash = await hashPassword("a-secure-test-password");
  const inactive = userFixture({ passwordHash, status: "INACTIVE", isActive: false });
  const suspended = userFixture({ id: "64c13ab08edf48a008793cad", email: "suspended@example.org", passwordHash, status: "SUSPENDED" });
  const { repository } = createMemoryUserRepository([inactive, suspended]);
  const service = new AuthService(repository);
  await assert.rejects(service.login({ email: inactive.email, password: "a-secure-test-password" }), (error: unknown) => error instanceof AuthError && error.code === "ACCOUNT_INACTIVE");
  await assert.rejects(service.login({ email: suspended.email, password: "a-secure-test-password" }), (error: unknown) => error instanceof AuthError && error.code === "ACCOUNT_SUSPENDED");
});

test("profile updates are normalized and public results never expose password hashes", async () => {
  const { repository } = createMemoryUserRepository([userFixture({ passwordHash: "private-hash" })]);
  const result = await new AuthService(repository).updateOwnProfile(userFixture().id, { name: " Updated Name ", email: "NEW@example.org" });
  assert.equal(result.name, "Updated Name");
  assert.equal(result.email, "new@example.org");
  assert.equal("passwordHash" in result, false);
});

test("password changes verify the old password and rotate all existing sessions", async () => {
  const member = userFixture({ passwordHash: await hashPassword("a-secure-test-password") });
  const { repository } = createMemoryUserRepository([member]);
  const service = new AuthService(repository);
  await assert.rejects(service.changePassword(member.id, "incorrect-password", "a-new-secure-password"), (error: unknown) => error instanceof AuthError && error.code === "CURRENT_PASSWORD_INCORRECT");
  const result = await service.changePassword(member.id, "a-secure-test-password", "a-new-secure-password");
  assert.equal(verifyAccessToken(result.token).sv, 1);
  assert.equal("passwordHash" in result.user, false);
});

test("password reset tokens are one-use, hashed at rest, and rotate sessions", async () => {
  const member = userFixture({ passwordHash: await hashPassword("a-secure-test-password") });
  const { repository, resetTokens, users } = createMemoryUserRepository([member]);
  const service = new AuthService(repository);
  const reset = await service.createPasswordReset(member.email);
  assert.ok(reset);
  assert.equal(resetTokens.has(reset.token), false);
  const updated = await service.resetPassword(reset.token, "a-reset-password-123");
  assert.equal(users.get(updated.id)?.sessionVersion, 1);
  await assert.rejects(service.resetPassword(reset.token, "another-reset-password"), (error: unknown) => error instanceof AuthError && error.code === "INVALID_RESET_TOKEN");
  assert.equal((await service.login({ email: member.email, password: "a-reset-password-123" })).user.id, member.id);
});

test("expired password reset tokens cannot be used", async () => {
  const member = userFixture({ passwordHash: await hashPassword("a-secure-test-password") });
  const { repository } = createMemoryUserRepository([member]);
  const expiredToken = "expired-reset-token-for-test";
  await repository.createResetToken({
    userId: member.id,
    tokenHash: createHash("sha256").update(expiredToken).digest("hex"),
    expiresAt: new Date(Date.now() - 60_000),
  });
  await assert.rejects(new AuthService(repository).resetPassword(expiredToken, "a-new-secure-password"), (error: unknown) => error instanceof AuthError && error.code === "INVALID_RESET_TOKEN");
});

test("role hierarchy prevents admins from changing administrator roles and protects self", async () => {
  const admin = userFixture({ role: "ADMIN" });
  const member = userFixture({ id: "64c13ab08edf48a008793cad", email: "ordinary@example.org", role: "USER" });
  const otherAdmin = userFixture({ id: "64c13ab08edf48a008793cae", email: "admin@example.org", role: "ADMIN" });
  const { repository } = createMemoryUserRepository([admin, member, otherAdmin]);
  const service = new AuthService(repository);
  assert.equal((await service.updateUserRole(member.id, "MODERATOR", admin)).role, "MODERATOR");
  await assert.rejects(service.updateUserRole(member.id, "SUPER_ADMIN", admin), (error: unknown) => error instanceof AuthError && error.code === "ROLE_ESCALATION_FORBIDDEN");
  await assert.rejects(service.updateUserRole(otherAdmin.id, "USER", admin), (error: unknown) => error instanceof AuthError && error.code === "FORBIDDEN");
  await assert.rejects(service.updateUserRole(admin.id, "USER", admin), (error: unknown) => error instanceof AuthError && error.code === "FORBIDDEN");
});

test("only SUPER_ADMIN can change another SUPER_ADMIN role or grant that role", async () => {
  const superAdmin = userFixture({ role: "SUPER_ADMIN" });
  const otherSuperAdmin = userFixture({ id: "64c13ab08edf48a008793cad", email: "super2@example.org", role: "SUPER_ADMIN" });
  const admin = userFixture({ id: "64c13ab08edf48a008793cae", email: "admin@example.org", role: "ADMIN" });
  const { repository } = createMemoryUserRepository([superAdmin, otherSuperAdmin, admin]);
  const service = new AuthService(repository);
  await assert.rejects(service.updateUserRole(admin.id, "SUPER_ADMIN", admin), (error: unknown) => error instanceof AuthError && error.code === "FORBIDDEN");
  assert.equal((await service.updateUserRole(admin.id, "SUPER_ADMIN", superAdmin)).role, "SUPER_ADMIN");
  await assert.rejects(service.updateUserRole(otherSuperAdmin.id, "ADMIN", admin), (error: unknown) => error instanceof AuthError && error.code === "FORBIDDEN");
  assert.equal((await service.updateUserRole(otherSuperAdmin.id, "ADMIN", superAdmin)).role, "ADMIN");
});

test("users cannot change their own status and super-admin status updates are restricted", async () => {
  const superAdmin = userFixture({ role: "SUPER_ADMIN" });
  const admin = userFixture({ id: "64c13ab08edf48a008793cad", email: "admin@example.org", role: "ADMIN" });
  const { repository, users } = createMemoryUserRepository([superAdmin, admin]);
  const service = new AuthService(repository);
  await assert.rejects(service.updateUserStatus(superAdmin.id, "SUSPENDED", superAdmin), (error: unknown) => error instanceof AuthError && error.code === "FORBIDDEN");
  await assert.rejects(service.updateUserStatus(superAdmin.id, "SUSPENDED", admin), (error: unknown) => error instanceof AuthError && error.code === "FORBIDDEN");
  assert.equal((await service.updateUserStatus(admin.id, "SUSPENDED", superAdmin)).status, "SUSPENDED");
  assert.equal(users.get(admin.id)?.sessionVersion, 1);
});

test("user management search, filters, and pagination return bounded results", async () => {
  const first = userFixture({ name: "A Volunteer", role: "VOLUNTEER" });
  const second = userFixture({ id: "64c13ab08edf48a008793cad", name: "A Moderator", email: "moderator@example.org", role: "MODERATOR" });
  const { repository } = createMemoryUserRepository([first, second]);
  const result = await new AuthService(repository).listUsers({ q: "moderator", role: "MODERATOR", page: 1, pageSize: 1 });
  assert.equal(result.total, 1);
  assert.equal(result.users[0]?.id, second.id);
  assert.equal(result.pageCount, 1);
});
