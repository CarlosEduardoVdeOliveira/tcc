const localId = () => `local_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
const parse = record => JSON.parse(record.payload || '{}');

async function records(database, table) {
  return database.get(table).query().fetch();
}

export async function list(database, table, beehiveId) {
  const rows = await records(database, table);
  const values = rows
    .map(parse)
    .filter(item => beehiveId == null || String(item.beehiveId) === String(beehiveId));
  const seen = new Set();
  return values.filter(item => {
    const key = item.clientMutationId || item.remoteId || item.id;
    if (key == null || seen.has(String(key))) return false;
    seen.add(String(key));
    return true;
  });
}

export async function find(database, table, id) {
  const row = (await records(database, table)).find(item => String(parse(item).id) === String(id));
  return row ? parse(row) : null;
}

export async function save(database, table, value, beehiveId = value.beehiveId, isRemote = false) {
  let saved;
  await database.write(async () => {
    const collection = database.get(table);
    const rows = await collection.query().fetch();
    const existing = rows.find(row => {
      const current = parse(row);
      return String(current.id) === String(value.id)
        || (value.clientMutationId && current.clientMutationId === value.clientMutationId)
        || (value.id != null && String(current.remoteId) === String(value.id))
        || (value.remoteId != null && String(current.id) === String(value.remoteId));
    });
    const previous = existing ? parse(existing) : {};
    const keepLocalId = isRemote && String(previous.id || '').startsWith('local_');
    const now = new Date().toISOString();
    const payload = {
      ...previous,
      ...value,
      id: keepLocalId ? previous.id : value.id || localId(),
      remoteId: value.remoteId || (isRemote && keepLocalId ? value.id : previous.remoteId),
      beehiveId: beehiveId ?? value.beehiveId,
      createdAt: value.createdAt || now,
      updatedAt: now,
      isLocal: String(value.id || '').startsWith('local_') || !value.id,
      isSynced: isRemote || !!value.isSynced,
    };
    if (existing) {
      await existing.update(row => {
        row.payload = JSON.stringify(payload);
        row.syncState = payload.isSynced ? 'synced' : 'pending';
        row.beehiveId = String(payload.beehiveId || '');
      });
    } else {
      await collection.create(row => {
        row.payload = JSON.stringify(payload);
        row.syncState = 'pending';
        row.beehiveId = String(payload.beehiveId || '');
      });
    }
    saved = payload;
  });
  return saved;
}

export async function remove(database, table, id) {
  let removed = false;
  await database.write(async () => {
    const rows = await database.get(table).query().fetch();
    const record = rows.find(row => String(parse(row).id) === String(id));
    if (record) {
      await record.destroyPermanently();
      removed = true;
    }
  });
  return removed;
}

export async function enqueue(database, operation) {
  let result;
  await database.write(async () => {
    result = await database.get('pending_operations').create(row => {
      row.payload = JSON.stringify({ ...operation, id: operation.id || localId() });
      row.syncState = 'pending';
      row.beehiveId = '';
    });
  });
  return parse(result);
}

export async function pending(database) {
  return (await records(database, 'pending_operations')).map(parse);
}

export async function removePending(database, id) {
  return remove(database, 'pending_operations', id);
}

export async function replacePending(database, operations) {
  await database.write(async () => {
    const collection = database.get('pending_operations');
    const existing = await collection.query().fetch();
    await Promise.all(existing.map(row => row.destroyPermanently()));
    await Promise.all(operations.map(operation => collection.create(row => {
      row.payload = JSON.stringify(operation);
      row.syncState = 'pending';
      row.beehiveId = '';
    })));
  });
}

export async function replaceCollection(database, table, values) {
  await database.write(async () => {
    const collection = database.get(table);
    const existing = await collection.query().fetch();
    await Promise.all(existing.map(row => row.destroyPermanently()));
    await Promise.all(values.map(value => collection.create(row => {
      row.payload = JSON.stringify({ ...value, isSynced: true, isLocal: false });
      row.syncState = 'synced';
      row.beehiveId = String(value.beehiveId || '');
    })));
  });
}

export async function markSynced(database, table, localRecordId, remoteId) {
  const row = (await records(database, table)).find(item => String(parse(item).id) === String(localRecordId));
  if (!row) return null;
  let updated;
  await database.write(async () => row.update(record => {
    const value = parse(record);
    updated = { ...value, remoteId, isLocal: false, isSynced: true };
    record.payload = JSON.stringify(updated);
    record.syncState = 'synced';
  }));
  return updated;
}

export async function remoteIdFor(database, table, localRecordId) {
  const row = (await records(database, table)).find(item => String(parse(item).id) === String(localRecordId));
  return row ? parse(row).remoteId || null : null;
}
