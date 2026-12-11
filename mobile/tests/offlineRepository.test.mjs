import test from 'node:test';
import assert from 'node:assert/strict';
import { enqueue, find, list, pending, remove, removePending, save } from '../database/offlineRepository.js';

function fakeDatabase() {
  const tables = new Map();
  const get = name => {
    if (!tables.has(name)) tables.set(name, []);
    const rows = tables.get(name);
    return {
      query: () => ({ fetch: async () => [...rows] }),
      create: async builder => {
        const row = {
          payload: '', syncState: '', beehiveId: '',
          update: async fn => fn(row),
          destroyPermanently: async () => rows.splice(rows.indexOf(row), 1),
        };
        builder(row);
        rows.push(row);
        return row;
      },
    };
  };
  return { get, write: async callback => callback() };
}

test('saves records with stable local IDs and merges subsequent updates', async () => {
  const db = fakeDatabase();
  const first = await save(db, 'beehives', { name: 'Norte' });
  const second = await save(db, 'beehives', { id: first.id, status: 'ativa' });

  assert.match(first.id, /^local_/);
  assert.equal(second.id, first.id);
  assert.equal(second.name, 'Norte');
  assert.equal(second.status, 'ativa');
  assert.equal((await list(db, 'beehives')).length, 1);
  assert.equal((await find(db, 'beehives', first.id)).isSynced, false);
});

test('filters child records by beehive and removes only the requested record', async () => {
  const db = fakeDatabase();
  const one = await save(db, 'activities', { name: 'A' }, 'hive-1');
  await save(db, 'activities', { name: 'B' }, 'hive-2');

  assert.deepEqual((await list(db, 'activities', 'hive-1')).map(row => row.name), ['A']);
  assert.equal(await remove(db, 'activities', one.id), true);
  assert.equal(await remove(db, 'activities', one.id), false);
  assert.equal((await list(db, 'activities')).length, 1);
});

test('merges the server response into its offline row after synchronization', async () => {
  const db = fakeDatabase();
  const local = await save(db, 'activities', {
    id: 'local_activity_1',
    clientMutationId: 'mutation_activity_1',
    descriptions: 'Inspeção',
  }, 7);

  const merged = await save(db, 'activities', {
    id: 42,
    clientMutationId: 'mutation_activity_1',
    descriptions: 'Inspeção',
  }, 7, true);

  assert.equal(merged.id, local.id);
  assert.equal(merged.remoteId, 42);
  assert.equal(merged.isSynced, true);
  assert.equal((await list(db, 'activities', 7)).length, 1);
});

test('deduplicates older local and remote cache rows linked by remote ID', async () => {
  const db = fakeDatabase();
  await save(db, 'activities', { id: 'local_activity_2', remoteId: 43, descriptions: 'Visita' }, 7);
  await save(db, 'activities', { id: 43, descriptions: 'Visita' }, 7, true);

  assert.equal((await list(db, 'activities', 7)).length, 1);
});

test('persists pending operations in the WatermelonDB operation table', async () => {
  const db = fakeDatabase();
  const operation = await enqueue(db, { type: 'CREATE_BEEHIVE', data: { name: 'Sul' } });

  assert.equal((await pending(db)).length, 1);
  assert.equal(await removePending(db, operation.id), true);
  assert.deepEqual(await pending(db), []);
});
