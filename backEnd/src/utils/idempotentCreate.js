export async function createIdempotently(prisma, modelName, data, clientMutationId) {
  const recordData = { ...(data || {}) };
  delete recordData.clientMutationId;
  if (!clientMutationId) return prisma[modelName].create({ data: recordData });

  // Allows the backend to recover automatically when the app is upgraded
  // before its SQLite migration has been applied. The SQL is static.
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "offline_mutations" (
      "clientMutationId" TEXT NOT NULL PRIMARY KEY,
      "resource" TEXT NOT NULL,
      "recordId" INTEGER NOT NULL,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const findCommitted = async (client) => {
    const rows = await client.$queryRaw`
      SELECT "recordId" FROM "offline_mutations"
      WHERE "clientMutationId" = ${clientMutationId} AND "resource" = ${modelName}
      LIMIT 1
    `;
    if (!rows.length) return null;
    return client[modelName].findUnique({ where: { id: Number(rows[0].recordId) } });
  };

  const existing = await findCommitted(prisma);
  if (existing) return existing;

  try {
    return await prisma.$transaction(async (transaction) => {
      const raced = await findCommitted(transaction);
      if (raced) return raced;

      const created = await transaction[modelName].create({ data: recordData });
      await transaction.$executeRaw`
        INSERT INTO "offline_mutations" ("clientMutationId", "resource", "recordId")
        VALUES (${clientMutationId}, ${modelName}, ${created.id})
      `;
      return created;
    });
  } catch (error) {
    // A concurrent retry may have committed this mutation first.
    const committed = await findCommitted(prisma);
    if (committed) return committed;
    throw error;
  }
}
