import assert from "node:assert/strict";
import { test } from "node:test";
import { createAccessToken } from "../lib/auth";
import { createUsersHandlers } from "./users.handlers";
import { AuthService } from "./auth.service";
import { createMemoryUserRepository, userFixture } from "../test-utils/memory-users";

const adminId = "64c13ab08edf48a008793cac";
const memberId = "64c13ab08edf48a008793cad";

function adminRequest(path: string, method = "GET", body?: unknown) {
  const token = createAccessToken(adminId, 0);
  return new Request(`http://seba.test${path}`, {
    method,
    headers: { Cookie: `seba_session=${token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

test("admin APIs provide search, role/status filters, pagination and safe user details", async () => {
  const admin = userFixture({ id: adminId, role: "ADMIN", email: "admin@example.org" });
  const member = userFixture({ id: memberId, role: "USER", name: "Seba Member", email: "member@example.org", passwordHash: "secret-hash" });
  const moderator = userFixture({ id: "64c13ab08edf48a008793cae", role: "MODERATOR", name: "Other Member", email: "other@example.org" });
  const { repository } = createMemoryUserRepository([admin, member, moderator]);
  const handlers = createUsersHandlers(new AuthService(repository));

  const list = await handlers.listUsers(adminRequest("/api/users?q=seba&page=1&pageSize=1&role=USER&status=ACTIVE"));
  assert.equal(list.status, 200);
  const result = await list.json() as { users: Array<Record<string, unknown>>; total: number; page: number; pageSize: number; pageCount: number };
  assert.equal(result.total, 1);
  assert.equal(result.page, 1);
  assert.equal(result.pageSize, 1);
  assert.equal("passwordHash" in result.users[0]!, false);

  const details = await handlers.getUser(adminRequest(`/api/users/${memberId}`), memberId);
  assert.equal(details.status, 200);
  assert.equal((await details.json() as { user: { id: string } }).user.id, memberId);
  const profile = await handlers.updateUser(adminRequest(`/api/users/${memberId}`, "PATCH", { name: "Managed Member" }), memberId);
  assert.equal(profile.status, 200);
  assert.equal((await profile.json() as { user: { name: string } }).user.name, "Managed Member");
  const privilegeInjection = await handlers.updateUser(adminRequest(`/api/users/${memberId}`, "PATCH", { role: "ADMIN" }), memberId);
  assert.equal(privilegeInjection.status, 400);
});

test("admin role and status APIs work and cannot be applied to the caller's own account", async () => {
  const admin = userFixture({ id: adminId, role: "ADMIN", email: "admin@example.org" });
  const member = userFixture({ id: memberId, role: "USER", email: "member@example.org" });
  const { repository, users } = createMemoryUserRepository([admin, member]);
  const handlers = createUsersHandlers(new AuthService(repository));

  const role = await handlers.updateRole(adminRequest(`/api/users/${memberId}/role`, "PATCH", { role: "MODERATOR" }), memberId);
  assert.equal(role.status, 200);
  assert.equal((await role.json() as { user: { role: string } }).user.role, "MODERATOR");
  const status = await handlers.updateStatus(adminRequest(`/api/users/${memberId}/status`, "PATCH", { status: "SUSPENDED" }), memberId);
  assert.equal(status.status, 200);
  assert.equal((await status.json() as { user: { status: string } }).user.status, "SUSPENDED");
  assert.equal(users.get(memberId)?.sessionVersion, 2);

  const ownRole = await handlers.updateRole(adminRequest(`/api/users/${adminId}/role`, "PATCH", { role: "USER" }), adminId);
  assert.equal(ownRole.status, 403);
  const ownStatus = await handlers.updateStatus(adminRequest(`/api/users/${adminId}/status`, "PATCH", { status: "INACTIVE" }), adminId);
  assert.equal(ownStatus.status, 403);
});

test("non-admin users cannot access list or user-detail APIs", async () => {
  const admin = userFixture({ id: adminId, role: "ADMIN", email: "admin@example.org" });
  const member = userFixture({ id: memberId, role: "USER" });
  const { repository } = createMemoryUserRepository([admin, member]);
  const handlers = createUsersHandlers(new AuthService(repository));
  const token = createAccessToken(memberId, 0);
  const request = new Request("http://seba.test/api/users", { headers: { Cookie: `seba_session=${token}` } });
  assert.equal((await handlers.listUsers(request)).status, 403);
  assert.equal((await handlers.getUser(request, adminId)).status, 403);
});
