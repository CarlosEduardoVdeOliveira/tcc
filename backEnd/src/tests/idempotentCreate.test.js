import { createIdempotently } from "../utils/idempotentCreate.js";
import { jest } from "@jest/globals";

describe("createIdempotently", () => {
  test("reuses the record created by a retry with the same mutation ID", async () => {
    const records = new Map();
    const mutations = new Map();
    let nextId = 1;
    const prisma = {
      activity: {
        create: jest.fn(async ({ data }) => {
          const record = { id: nextId++, ...data };
          records.set(record.id, record);
          return record;
        }),
        findUnique: jest.fn(async ({ where }) => records.get(where.id) || null),
      },
      $queryRaw: jest.fn(async (_strings, mutationId, resource) => {
        const recordId = mutations.get(`${resource}:${mutationId}`);
        return recordId ? [{ recordId }] : [];
      }),
      $executeRaw: jest.fn(async (_strings, mutationId, resource, recordId) => {
        mutations.set(`${resource}:${mutationId}`, recordId);
      }),
      $executeRawUnsafe: jest.fn(async () => 0),
      $transaction: jest.fn(async (callback) => callback(prisma)),
    };

    const first = await createIdempotently(prisma, "activity", { name: "Inspection" }, "mutation-1");
    const retry = await createIdempotently(prisma, "activity", { name: "Inspection" }, "mutation-1");

    expect(retry).toEqual(first);
    expect(prisma.activity.create).toHaveBeenCalledTimes(1);
  });

  test("creates ordinary online requests without a mutation ID", async () => {
    const record = { id: 14 };
    const prisma = { activity: { create: jest.fn().mockResolvedValue(record) } };

    await expect(createIdempotently(prisma, "activity", { name: "Food" })).resolves.toBe(record);
    expect(prisma.activity.create).toHaveBeenCalledWith({ data: { name: "Food" } });
  });
});
