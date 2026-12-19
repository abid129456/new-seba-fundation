import assert from "node:assert/strict";
import { test } from "node:test";
import { createAccessToken } from "../lib/auth";
import { createAuthHandlers } from "./auth.handlers";
import { AuthService } from "./auth.service";
import { createMemoryUserRepository, userFixture } from "../test-utils/memory-users";
import { requireAdmin } from "../middleware/auth";

let requestSequence = 20;

function jsonRequest(path: string, body?: unknown, cookie?: string, method = "POST", origin?: string) {
  return new Request(`http://seba.test${path}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
      ...(origin ? { Origin: origin } : {}),
      "x-forwarded-for": `192.0.2.${requestSequence++}`,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

test("register, current-user access, profile update, and secure logout work through handlers", async () => {
  const { repository } = createMemoryUserRepository();
  const handlers = createAuthHandlers(new AuthService(repository));
  const registration = await handlers.register(jsonRequest("/api/auth/register", {
    name: "Route Member", email: "ROUTE@example.org", password: "a-secure-test-password",
  }));
  assert.equal(registration.status, 201);
  const setCookie = registration.headers.get("set-cookie");
  assert.ok(setCookie?.includes("HttpOnly"));
  assert.ok(setCookie?.includes("SameSite=Lax"));
  assert.ok(setCookie?.includes("Path=/;"));
  assert.ok(setCookie?.includes("seba_session=; HttpOnly; Path=/api;"));
  assert.ok(setCookie?.includes("Max-Age=604800"));
  const cookie = setCookie?.split(";")[0];
  assert.ok(cookie);

  const current = await handlers.me(jsonRequest("/api/auth/me", undefined, cookie, "GET"));
  assert.equal(current.status, 200);
  const { user } = await current.json() as { user: Record<string, unknown> };
  assert.equal(user.email, "route@example.org");
  assert.equal(user.role, "USER");
  assert.equal("passwordHash" in user, false);

  const profile = await handlers.updateProfile(jsonRequest("/api/auth/profile", { name: "Updated Member" }, cookie, "PATCH"));
  assert.equal(profile.status, 200);
  assert.equal((await profile.json() as { user: { name: string } }).user.name, "Updated Member");
  const logout = await handlers.logout(jsonRequest("/api/auth/logout", undefined, cookie));
  assert.equal(logout.status, 204);
  assert.ok(logout.headers.get("set-cookie")?.includes("Max-Age=0"));
  assert.equal((await handlers.me(jsonRequest("/api/auth/me", undefined, cookie, "GET"))).status, 401);
});

test("admin page session cookie authorizes admins and rejects regular users", async () => {
  const admin = userFixture({ id: "64c13ab08edf48a008793cad", role: "ADMIN" });
  const member = userFixture({ id: "64c13ab08edf48a008793cae", role: "USER" });
  const { repository } = createMemoryUserRepository([admin, member]);
  const service = new AuthService(repository);
  const adminRequest = new Request("http://seba.test/admin", { headers: { Cookie: `seba_session=${createAccessToken(admin.id, 0)}` } });
  const userRequest = new Request("http://seba.test/admin", { headers: { Cookie: `seba_session=${createAccessToken(member.id, 0)}` } });
  assert.equal((await requireAdmin(adminRequest, service)).role, "ADMIN");
  await assert.rejects(() => requireAdmin(userRequest, service), { statusCode: 403 });
});

test("invalid, expired, and missing sessions are rejected", async () => {
  const { repository } = createMemoryUserRepository();
  const service = new AuthService(repository);
  const registered = await service.register({ name: "Expired Member", email: "expired@example.org", password: "a-secure-test-password" });
  const handlers = createAuthHandlers(service);
  const missing = await handlers.me(jsonRequest("/api/auth/me", undefined, undefined, "GET"));
  assert.equal(missing.status, 401);
  const invalid = await handlers.me(jsonRequest("/api/auth/me", undefined, "seba_session=invalid", "GET"));
  assert.equal(invalid.status, 401);
  const expiredToken = createAccessToken(registered.user.id, 0, "-1s");
  const expired = await handlers.me(jsonRequest("/api/auth/me", undefined, `seba_session=${expiredToken}`, "GET"));
  assert.equal(expired.status, 401);
});

test("duplicate registration and incorrect login return safe errors; cross-origin writes are blocked", async () => {
  const { repository } = createMemoryUserRepository();
  const handlers = createAuthHandlers(new AuthService(repository));
  const payload = { name: "Auth Member", email: "auth@example.org", password: "a-secure-test-password" };
  assert.equal((await handlers.register(jsonRequest("/api/auth/register", payload))).status, 201);
  const duplicate = await handlers.register(jsonRequest("/api/auth/register", payload));
  assert.equal(duplicate.status, 409);
  const login = await handlers.login(jsonRequest("/api/auth/login", { email: payload.email, password: "wrong-password" }));
  assert.equal(login.status, 401);
  const csrf = await handlers.logout(jsonRequest("/api/auth/logout", undefined, undefined, "POST", "https://attacker.invalid"));
  assert.equal(csrf.status, 403);
});

test("forgot and reset password sends a configured email and consumes the token once", async () => {
  const { repository } = createMemoryUserRepository();
  const service = new AuthService(repository);
  await service.register({ name: "Reset Member", email: "reset@example.org", password: "a-secure-test-password" });
  let deliveredUrl = "";
  const handlers = createAuthHandlers(service, {
    enabled: true,
    send: async (_email, resetUrl) => { deliveredUrl = resetUrl; },
  });

  const forgot = await handlers.forgotPassword(jsonRequest("/api/auth/forgot-password", { email: "reset@example.org" }));
  assert.equal(forgot.status, 202);
  assert.ok(deliveredUrl.startsWith("http://localhost:3000/reset-password?token="));
  const token = new URL(deliveredUrl).searchParams.get("token");
  assert.ok(token);

  const reset = await handlers.resetPassword(jsonRequest("/api/auth/reset-password", { token, newPassword: "a-new-reset-password" }));
  assert.equal(reset.status, 200);
  assert.equal((await handlers.resetPassword(jsonRequest("/api/auth/reset-password", { token, newPassword: "another-password" }))).status, 400);
  assert.equal((await handlers.login(jsonRequest("/api/auth/login", { email: "reset@example.org", password: "a-new-reset-password" }))).status, 200);
});

test("password reset fails safely when no email provider is configured", async () => {
  const handlers = createAuthHandlers(new AuthService(createMemoryUserRepository().repository), {
    enabled: false,
    send: async () => undefined,
  });
  const response = await handlers.forgotPassword(jsonRequest("/api/auth/forgot-password", { email: "someone@example.org" }));
  assert.equal(response.status, 503);
  assert.equal((await response.json() as { code: string }).code, "RESET_EMAIL_UNAVAILABLE");
});

test("forgot-password does not reveal whether an account exists when delivery fails", async () => {
  const { repository } = createMemoryUserRepository();
  const service = new AuthService(repository);
  await service.register({ name: "Delivery Member", email: "delivery@example.org", password: "a-secure-test-password" });
  const handlers = createAuthHandlers(service, { enabled: true, send: async () => { throw new Error("mail provider unavailable"); } });
  const active = await handlers.forgotPassword(jsonRequest("/api/auth/forgot-password", { email: "delivery@example.org" }));
  const unknown = await handlers.forgotPassword(jsonRequest("/api/auth/forgot-password", { email: "unknown@example.org" }));
  assert.equal(active.status, 202);
  assert.equal((await active.text()), await unknown.text());
});

test("registration, login, and reset requests are rate limited by client address", async () => {
  const { repository } = createMemoryUserRepository();
  const handlers = createAuthHandlers(new AuthService(repository), { enabled: true, send: async () => undefined });
  const withIp = (path: string, body: unknown, ip: string) => new Request(`http://seba.test${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });

  const loginStatuses: number[] = [];
  for (let index = 0; index < 11; index += 1) {
    loginStatuses.push((await handlers.login(withIp("/api/auth/login", { email: "nobody@example.org", password: "wrong-password" }, "198.51.100.11"))).status);
  }
  assert.equal(loginStatuses.slice(0, 10).every((status) => status === 401), true);
  assert.equal(loginStatuses[10], 429);

  const registrationStatuses: number[] = [];
  for (let index = 0; index < 6; index += 1) {
    registrationStatuses.push((await handlers.register(withIp("/api/auth/register", { name: "Rate User", email: `rate-${index}@example.org`, password: "a-secure-test-password" }, "198.51.100.12"))).status);
  }
  assert.equal(registrationStatuses.slice(0, 5).every((status) => status === 201), true);
  assert.equal(registrationStatuses[5], 429);

  const resetStatuses: number[] = [];
  for (let index = 0; index < 6; index += 1) {
    resetStatuses.push((await handlers.forgotPassword(withIp("/api/auth/forgot-password", { email: `unknown-${index}@example.org` }, "198.51.100.13"))).status);
  }
  assert.equal(resetStatuses.slice(0, 5).every((status) => status === 202), true);
  assert.equal(resetStatuses[5], 429);

  const tokenStatuses: number[] = [];
  for (let index = 0; index < 11; index += 1) {
    tokenStatuses.push((await handlers.resetPassword(withIp("/api/auth/reset-password", { token: "f".repeat(64), newPassword: "a-secure-test-password" }, "198.51.100.14"))).status);
  }
  assert.equal(tokenStatuses.slice(0, 10).every((status) => status === 400), true);
  assert.equal(tokenStatuses[10], 429);
});
