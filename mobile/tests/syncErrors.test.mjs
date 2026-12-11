import assert from "node:assert/strict";
import test from "node:test";
import { isTransientNetworkError } from "../utils/syncErrors.js";

test("recognizes a stopped backend as a transient network failure", () => {
  assert.equal(isTransientNetworkError({ code: "ERR_NETWORK", message: "Network Error" }), true);
});

test("does not treat API responses as connectivity failures", () => {
  assert.equal(isTransientNetworkError({ response: { status: 400 }, message: "Bad Request" }), false);
});

test("does not hide unexpected synchronization errors", () => {
  assert.equal(isTransientNetworkError(new Error("Invalid operation payload")), false);
});
