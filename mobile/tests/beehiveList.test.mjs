import assert from "node:assert/strict";
import test from "node:test";
import {
  filterBeehivesForProducer,
  removeCachedBeehive,
  withTimeout,
} from "../utils/beehiveList.js";

test("filters beehives when producer IDs have different primitive types", () => {
  const beehives = [
    { id: 1, producerId: 7 },
    { id: 2, producerId: "8" },
    { id: 3, producerId: 9 },
  ];

  assert.deepEqual(filterBeehivesForProducer(beehives, "8"), [beehives[1]]);
  assert.deepEqual(filterBeehivesForProducer(null, 7), []);
});

test("times out a stalled refresh so offline screens can finish loading", async () => {
  await assert.rejects(
    withTimeout(new Promise(() => {}), 5, "refresh timeout"),
    /refresh timeout/
  );
});

test("removes only the deleted beehive from the cached producer list", async () => {
  const values = new Map([
    [
      "beehives_7",
      JSON.stringify([
        { id: 1, name: "Norte" },
        { id: "2", name: "Sul" },
      ]),
    ],
  ]);
  const storage = {
    getItem: async (key) => values.get(key) ?? null,
    setItem: async (key, value) => values.set(key, value),
  };

  assert.equal(await removeCachedBeehive(storage, 7, 1), true);
  assert.deepEqual(JSON.parse(values.get("beehives_7")), [
    { id: "2", name: "Sul" },
  ]);
});
