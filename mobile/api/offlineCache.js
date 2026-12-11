import database from '../database/index.js';
import { remove, save } from '../database/offlineRepository.js';

export async function cacheResponse(table, response, beehiveId) {
  const data = response?.data;
  if (Array.isArray(data)) {
    await Promise.all(data.map(item => save(database, table, item, item.beehiveId ?? beehiveId, true)));
  } else if (data && typeof data === 'object' && data.id != null) {
    await save(database, table, data, data.beehiveId ?? beehiveId, true);
  }
  return response;
}

export async function removeCached(table, id) {
  return remove(database, table, id);
}
