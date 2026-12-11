import { offlineCreateProductionHoney, offlineDeleteProductionHoney, offlineGetProductionHoney, offlineUpdateProductionHoney } from "./offlineApi.js";
import { createProductionHoney, deleteProductionHoney, getProductionHoney, updateProductionHoney } from "./productionHoneyApi.js";
import syncService from "../utils/syncService.js";
import { cacheResponse, removeCached } from "./offlineCache.js";
import { createHybridRecord } from "./hybridCreate.js";

export const hybridGetProductionHoney = async (beehiveId) => {
  try {
    if (!syncService.isConnected()) return await offlineGetProductionHoney(beehiveId);
    return await cacheResponse('production_honey', await getProductionHoney(beehiveId), beehiveId);
  } catch (error) { if (error.response) throw error; return await offlineGetProductionHoney(beehiveId); }
};

export const hybridCreateProductionHoney = async (data) => {
  return createHybridRecord({ type: "CREATE_PRODUCTION_HONEY", table: "production_honey", data, onlineCreate: createProductionHoney, offlineCreate: offlineCreateProductionHoney });
};

export const hybridUpdateProductionHoney = async (data, id) => {
  try {
    if (!syncService.isConnected()) {
      const result = await offlineUpdateProductionHoney(data, id);
      await syncService.addPendingOperation("UPDATE_PRODUCTION_HONEY", data, id);
      return result;
    }
    return await cacheResponse('production_honey', await updateProductionHoney(data, id), data.beehiveId);
  } catch (error) {
    if (error.response) throw error;
    const result = await offlineUpdateProductionHoney(data, id);
    await syncService.addPendingOperation("UPDATE_PRODUCTION_HONEY", data, id);
    return result;
  }
};

export const hybridDeleteProductionHoney = async (id) => {
  try {
    if (!syncService.isConnected()) {
      const result = await offlineDeleteProductionHoney(id);
      await syncService.addPendingOperation("DELETE_PRODUCTION_HONEY", null, id);
      return result;
    }
    const result = await deleteProductionHoney(id);
    await removeCached('production_honey', id);
    return result;
  } catch (error) {
    if (error.response) throw error;
    const result = await offlineDeleteProductionHoney(id);
    await syncService.addPendingOperation("DELETE_PRODUCTION_HONEY", null, id);
    return result;
  }
};
