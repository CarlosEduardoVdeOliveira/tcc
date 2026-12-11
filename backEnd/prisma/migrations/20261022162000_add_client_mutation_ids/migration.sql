CREATE TABLE IF NOT EXISTS "offline_mutations" (
    "clientMutationId" TEXT NOT NULL PRIMARY KEY,
    "resource" TEXT NOT NULL,
    "recordId" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
