import { offlineCreateDisease, offlineDeleteDisease, offlineGetDisease, offlineUpdateDisease } from "./offlineApi.js";
import { createDisease, deleteDisease, getDisease, updateDisease } from "./diseaseApi.js";
import syncService from "../utils/syncService.js";
import { cacheResponse, removeCached } from "./offlineCache.js";
import { createHybridRecord } from "./hybridCreate.js";

export const hybridGetDisease = async (beehiveId) => {
  try {
    if (!syncService.isConnected()) return await offlineGetDisease(beehiveId);
    return await cacheResponse('diseases', await getDisease(beehiveId), beehiveId);
  } catch (error) { if (error.response) throw error; return await offlineGetDisease(beehiveId); }
};

export const hybridCreateDisease = async (data) => {
  return createHybridRecord({ type: "CREATE_DISEASE", table: "diseases", data, onlineCreate: createDisease, offlineCreate: offlineCreateDisease });
};

export const hybridUpdateDisease = async (data, id) => {
  try {
    if (!syncService.isConnected()) {
      const result = await offlineUpdateDisease(data, id);
      await syncService.addPendingOperation("UPDATE_DISEASE", data, id);
      return result;
    }
    return await cacheResponse('diseases', await updateDisease(data, id), data.beehiveId);
  } catch (error) {
    if (error.response) throw error;
    const result = await offlineUpdateDisease(data, id);
    await syncService.addPendingOperation("UPDATE_DISEASE", data, id);
    return result;
  }
};

export const hybridDeleteDisease = async (id) => {
  try {
    if (!syncService.isConnected()) {
      const result = await offlineDeleteDisease(id);
      await syncService.addPendingOperation("DELETE_DISEASE", null, id);
      return result;
    }
    const result = await deleteDisease(id);
    await removeCached('diseases', id);
    return result;
  } catch (error) {
    if (error.response) throw error;
    const result = await offlineDeleteDisease(id);
    await syncService.addPendingOperation("DELETE_DISEASE", null, id);
    return result;
  }
};
