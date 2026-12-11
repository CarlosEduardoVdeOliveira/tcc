import assert from "node:assert/strict";
import test from "node:test";
import { createUserApi } from "../utils/userApiCore.js";

test("getUser loads the current producer by cached ID and unwraps API data", async () => {
  const calls = [];
  const api = {
    get: async (path) => {
      calls.push(path);
      return { data: { id: 42, name: "Ana" } };
    },
  };
  const userApi = createUserApi({
    api,
    getCurrentUser: async () => ({ id: 42 }),
  });

  assert.deepEqual(await userApi.getUser(), { id: 42, name: "Ana" });
  assert.deepEqual(calls, ["/producer/42"]);
});

test("updateUser targets the authenticated producer and forwards profile data", async () => {
  const calls = [];
  const api = {
    put: async (...args) => calls.push(args),
  };
  const userApi = createUserApi({ api, getCurrentUser: async () => null });
  const data = { name: "Ana" };

  await userApi.updateUser(data, 9);
  assert.deepEqual(calls, [["/producer/9", data]]);
});

test("profile requests fail clearly when no local user ID exists", async () => {
  const userApi = createUserApi({
    api: { get: async () => assert.fail("API must not be called") },
    getCurrentUser: async () => null,
  });

  await assert.rejects(userApi.getUser(), /Usuário local não encontrado/);
});
