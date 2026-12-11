import assert from "node:assert/strict";
import test from "node:test";
import bcrypt from "bcryptjs";
import {
  buildOfflineRegistration,
  bcryptSaltFromBytes,
  canFallbackToOffline,
  hashOfflinePasswordWith,
  pendingRegistrationPasswordKey,
  shouldRestoreSignedInSession,
  verifyOfflineCredentials,
} from "../utils/offlineAuth.js";

test("pending registration passwords use valid SecureStore key characters", () => {
  const key = pendingRegistrationPasswordKey("op_123_abc");
  assert.equal(key, "pending_registration_password_op_123_abc");
  assert.match(key, /^[A-Za-z0-9._-]+$/);
});

test("explicit logout suppresses automatic session restore without requiring cache deletion", () => {
  assert.equal(shouldRestoreSignedInSession("token", "profile", null), true);
  assert.equal(shouldRestoreSignedInSession("token", "profile", "true"), false);
  assert.equal(shouldRestoreSignedInSession(null, "profile", null), false);
});

test("offline password hashing accepts secure bytes from a platform RNG", async () => {
  const salt = bcryptSaltFromBytes(new Uint8Array(16).fill(7));
  assert.match(salt, /^\$2b\$10\$[./A-Za-z0-9]{22}$/);

  const hashed = await hashOfflinePasswordWith("honey123", async (count) => {
    assert.equal(count, 16);
    return new Uint8Array(Array.from({ length: count }, (_, index) => index));
  });
  assert.equal(await bcrypt.compare("honey123", hashed), true);
  assert.equal(await bcrypt.compare("wrong", hashed), false);
});

test("offline registration keeps the password out of the WatermelonDB profile", () => {
  const registration = buildOfflineRegistration({
    name: "Ana",
    email: " ANA@example.com ",
    password: "honey123",
  }, "local_user_1");

  assert.equal(registration.email, "ana@example.com");
  assert.equal(registration.user.offlinePendingRegistration, true);
  assert.equal("password" in registration.user, false);
  assert.equal("password" in registration.operationData, false);
  assert.equal(registration.password, "honey123");
});

test("offline login accepts a cached account and checks its password", async () => {
  const passwordVerifier = await bcrypt.hash("honey123", 4);
  const user = { email: "beekeeper@example.com" };

  assert.equal(await verifyOfflineCredentials({
    user,
    passwordVerifier,
    email: " BEEKEEPER@example.com ",
    password: "honey123",
  }), true);
  assert.equal(await verifyOfflineCredentials({
    user,
    passwordVerifier,
    email: "beekeeper@example.com",
    password: "wrong-password",
  }), false);
});

test("offline login does not bypass invalid credentials for a server account", () => {
  const invalidCredentials = { response: { status: 401 } };
  assert.equal(canFallbackToOffline(invalidCredentials, { offlinePendingRegistration: false }), false);
  assert.equal(canFallbackToOffline(invalidCredentials, { offlinePendingRegistration: true }), true);
});

test("offline login falls back on network and server errors", () => {
  assert.equal(canFallbackToOffline(new Error("Network Error"), null), true);
  assert.equal(canFallbackToOffline({ response: { status: 503 } }, null), true);
  assert.equal(canFallbackToOffline({ response: { status: 400 } }, null), false);
});
