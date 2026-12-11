import { offlineCreateFood, offlineDeleteFood, offlineGetFood, offlineUpdateFood } from "./offlineApi.js";
import { createFood, deleteFood, getFood, updateFood } from "./foodApi.js";
import syncService from "../utils/syncService.js";
import { cacheResponse, removeCached } from "./offlineCache.js";
import { createHybridRecord } from "./hybridCreate.js";

export const hybridGetFood = async (beehiveId) => {
  try {
    if (!syncService.isConnected()) return await offlineGetFood(beehiveId);
    return await cacheResponse('foods', await getFood(beehiveId), beehiveId);
  } catch (error) { if (error.response) throw error; return await offlineGetFood(beehiveId); }
};

export const hybridCreateFood = async (data) => {
  return createHybridRecord({ type: "CREATE_FOOD", table: "foods", data, onlineCreate: createFood, offlineCreate: offlineCreateFood });
};

export const hybridUpdateFood = async (data, id) => {
  try {
    if (!syncService.isConnected()) {
      const result = await offlineUpdateFood(data, id);
      await syncService.addPendingOperation("UPDATE_FOOD", data, id);
      return result;
    }
    return await cacheResponse('foods', await updateFood(data, id), data.beehiveId);
  } catch (error) {
    if (error.response) throw error;
    const result = await offlineUpdateFood(data, id);
    await syncService.addPendingOperation("UPDATE_FOOD", data, id);
    return result;
  }
};

export const hybridDeleteFood = async (id) => {
  try {
    if (!syncService.isConnected()) {
      const result = await offlineDeleteFood(id);
      await syncService.addPendingOperation("DELETE_FOOD", null, id);
      return result;
    }
    const result = await deleteFood(id);
    await removeCached('foods', id);
    return result;
  } catch (error) {
    if (error.response) throw error;
    const result = await offlineDeleteFood(id);
    await syncService.addPendingOperation("DELETE_FOOD", null, id);
    return result;
  }
};
