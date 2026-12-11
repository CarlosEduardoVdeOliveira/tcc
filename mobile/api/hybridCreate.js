import syncService from "../utils/syncService.js";
import { cacheResponse } from "./offlineCache.js";

export function createClientMutationId() {
  return `mutation_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

export async function createHybridRecord({ type, table, data, onlineCreate, offlineCreate }) {
  const clientMutationId = data.clientMutationId || createClientMutationId();
  const mutationData = { ...data, clientMutationId };

  const queueForSync = async () => {
    const result = await offlineCreate(mutationData);
    await syncService.addPendingOperation(type, result.data, result.data.id, clientMutationId);
    return result;
  };

  if (!syncService.isConnected()) return queueForSync();

  try {
    const response = await onlineCreate(mutationData);
    return await cacheResponse(table, response, mutationData.beehiveId);
  } catch (error) {
    if (error.response && error.response.status < 500) throw error;
    console.log(`[HybridCreate] Enfileirando ${type} após falha da API:`, error.message);
    return queueForSync();
  }
}
