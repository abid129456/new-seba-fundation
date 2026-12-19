import assert from "node:assert/strict";
import { test } from "node:test";
import { createAccessToken, hashPassword, verifyAccessToken, verifyPassword } from "./auth.js";

test("password hashes verify only the original password", async () => {
  const hash = await hashPassword("a-secure-test-password");
  assert.notEqual(hash, "a-secure-test-password");
  assert.equal(await verifyPassword("a-secure-test-password", hash), true);
  assert.equal(await verifyPassword("not-the-password", hash), false);
});

test("access tokens carry a valid subject and reject tampering", () => {
  const token = createAccessToken("user-123");
  assert.equal(verifyAccessToken(token).sub, "user-123");
  assert.throws(() => verifyAccessToken(`${token}tampered`));
});
