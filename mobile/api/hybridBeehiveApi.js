import { offlineCreateBeehive, offlineDeleteBeehive, offlineGetBeehive, offlineGetBeehives, offlineUpdateBeehive } from "./offlineApi.js";
import { createBeehive, deleteBeehive, getBeehive, getBeehives, updateBeehive } from "./beehiveApi.js";
import syncService from "../utils/syncService.js";
import { cacheResponse, removeCached } from "./offlineCache.js";
import { createHybridRecord } from "./hybridCreate.js";

// BUG FIX: hybridApis usavam isOfflineMode() estático — agora usam syncService.isConnected()
// E enfileiram operações de escrita para sincronização posterior

export const hybridGetBeehives = async () => {
  try {
    if (!syncService.isConnected()) {
      return await offlineGetBeehives();
    }
    return await cacheResponse('beehives', await getBeehives());
  } catch (error) {
    if (error.response) throw error;
    console.log("[HybridBeehive] Fallback offline:", error.message);
    return await offlineGetBeehives();
  }
};

export const hybridGetBeehive = async (id) => {
  try {
    if (!syncService.isConnected()) return await offlineGetBeehive(id);
    return await cacheResponse('beehives', await getBeehive(id));
  } catch (error) {
    if (error.response) throw error;
    console.log("[HybridBeehive] Fallback offline:", error.message);
    return await offlineGetBeehive(id);
  }
};

export const hybridCreateBeehive = async (data) => {
  return createHybridRecord({ type: "CREATE_BEEHIVE", table: "beehives", data, onlineCreate: createBeehive, offlineCreate: offlineCreateBeehive });
};

export const hybridUpdateBeehive = async (id, data) => {
  try {
    if (!syncService.isConnected()) {
      const result = await offlineUpdateBeehive(id, data);
      await syncService.addPendingOperation("UPDATE_BEEHIVE", data, id);
      return result;
    }
    return await cacheResponse('beehives', await updateBeehive(id, data));
  } catch (error) {
    if (error.response) throw error;
    console.log("[HybridBeehive] Fallback offline:", error.message);
    const result = await offlineUpdateBeehive(id, data);
    await syncService.addPendingOperation("UPDATE_BEEHIVE", data, id);
    return result;
  }
};

export const hybridDeleteBeehive = async (id) => {
  try {
    if (!syncService.isConnected()) {
      const result = await offlineDeleteBeehive(id);
      await syncService.addPendingOperation("DELETE_BEEHIVE", null, id);
      return result;
    }
    const result = await deleteBeehive(id);
    await removeCached('beehives', id);
    return result;
  } catch (error) {
    if (error.response) throw error;
    console.log("[HybridBeehive] Fallback offline:", error.message);
    const result = await offlineDeleteBeehive(id);
    await syncService.addPendingOperation("DELETE_BEEHIVE", null, id);
    return result;
  }
};
